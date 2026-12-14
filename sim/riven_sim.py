#!/usr/bin/env python3
"""RIVEN Simulator — runs the real RIVEN ISO in QEMU and shows it in a browser.

This is not a mock-up: the page is a VNC view (noVNC) of an actual QEMU virtual
machine booting the ISO produced by `riven-build`. The server only listens on
127.0.0.1 and is started by `sim/riven-sim` (which also fetches noVNC).

API (JSON):
  GET  /api/status            VM state, machine info, parsed self-test results
  GET  /api/serial?offset=N   serial console bytes from offset N
  GET  /api/history           boot-test history from tests/boot
  POST /api/start {"firmware": "bios"|"uefi"}
  POST /api/stop
  POST /api/reset
  POST /api/keys {"keys": "ctrl-alt-delete"}   (QEMU sendkey syntax)
POST requests must carry the header `X-Riven-Sim: 1`. Browsers cannot attach a
custom header cross-origin without a CORS preflight, which this server never
approves, so other websites cannot drive the VM.
"""
import hashlib
import json
import mimetypes
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
WORK = Path(os.environ.get("RIVEN_WORK", Path.home() / "riven-work"))
OUT = WORK / "out"
NOVNC = Path(os.environ["RIVEN_NOVNC_DIR"])
ISO = Path(os.environ["RIVEN_SIM_ISO"])
HOST = "127.0.0.1"
HTTP_PORT = int(os.environ.get("RIVEN_SIM_PORT", "7700"))
VNC_DISPLAY = int(os.environ.get("RIVEN_SIM_VNC_DISPLAY", "17"))  # TCP 5900+17
WS_PORT = int(os.environ.get("RIVEN_SIM_WS_PORT", "5717"))
RUN = WORK / "sim"
SERIAL = RUN / "serial.log"
MONITOR = RUN / "monitor.sock"
KEY_RE = re.compile(r"^[a-z0-9_]+(-[a-z0-9_]+)*$")
SELFTEST_RE = re.compile(r"riven: SELFTEST (PASS|FAIL) (\S+)")
OVMF_CODE = [Path("/usr/share/OVMF/OVMF_CODE_4M.fd"), Path("/usr/share/OVMF/OVMF_CODE.fd")]


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


class VM:
    """One QEMU instance at a time, guarded by a lock."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.proc: subprocess.Popen | None = None
        self.firmware = "bios"
        self.started_at = 0.0
        self.accel = "kvm" if os.access("/dev/kvm", os.W_OK) else "tcg"
        RUN.mkdir(parents=True, exist_ok=True)

    def running(self) -> bool:
        return self.proc is not None and self.proc.poll() is None

    def start(self, firmware: str) -> None:
        if firmware not in ("bios", "uefi"):
            raise ValueError("firmware must be bios or uefi")
        with self.lock:
            self._stop_locked()
            SERIAL.write_bytes(b"")
            MONITOR.unlink(missing_ok=True)
            args = [
                "qemu-system-x86_64", "-machine", "q35", "-accel", self.accel,
                "-cpu", "host" if self.accel == "kvm" else "max", "-smp", "2", "-m", "1024",
                "-cdrom", str(ISO), "-boot", "d", "-vga", "std",
                "-device", "virtio-rng-pci", "-nic", "user,model=virtio-net-pci",
                "-serial", f"file:{SERIAL}",
                "-monitor", f"unix:{MONITOR},server,nowait",
                "-vnc", f"{HOST}:{VNC_DISPLAY},websocket={HOST}:{WS_PORT}",
                "-name", "RIVEN simulator",
            ]
            if firmware == "uefi":
                code = next((c for c in OVMF_CODE if c.exists()), None)
                if code is None:
                    raise RuntimeError("OVMF firmware not installed")
                vars_copy = RUN / "ovmf-vars.fd"
                shutil.copyfile(str(code).replace("CODE", "VARS"), vars_copy)
                args += ["-drive", f"if=pflash,format=raw,readonly=on,file={code}",
                         "-drive", f"if=pflash,format=raw,file={vars_copy}"]
            log = (RUN / "qemu.log").open("wb")
            self.proc = subprocess.Popen(args, stdout=log, stderr=subprocess.STDOUT,
                                         start_new_session=True)
            self.firmware = firmware
            self.started_at = time.time()
        # Wait until the websocket listener is up so the page can connect at once.
        for _ in range(50):
            if not self.running():
                raise RuntimeError("QEMU exited: " + (RUN / "qemu.log").read_text(errors="replace")[-400:])
            try:
                socket.create_connection((HOST, WS_PORT), timeout=0.2).close()
                return
            except OSError:
                time.sleep(0.1)

    def _stop_locked(self) -> None:
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
        self.proc = None

    def stop(self) -> None:
        with self.lock:
            self._stop_locked()

    def monitor(self, command: str) -> None:
        if not self.running():
            raise RuntimeError("VM is not running")
        with socket.socket(socket.AF_UNIX) as s:
            s.settimeout(2)
            s.connect(str(MONITOR))
            s.recv(4096)  # banner
            s.sendall(command.encode() + b"\n")
            time.sleep(0.1)

    def status(self) -> dict:
        serial = SERIAL.read_text(errors="replace") if SERIAL.exists() else ""
        tests: dict[str, str] = {}
        for result, name in SELFTEST_RE.findall(serial):
            tests[name] = result
        boot = "ok" if "RIVEN_BOOT_OK" in serial else "fail" if "RIVEN_BOOT_FAIL" in serial else "pending"
        return {
            "running": self.running(),
            "firmware": self.firmware,
            "accel": self.accel,
            "uptime": round(time.time() - self.started_at) if self.running() else 0,
            "ws_port": WS_PORT,
            "boot": boot,
            "selftests": [{"name": n, "result": r} for n, r in tests.items()],
        }


VM_INSTANCE = VM()
MACHINE_INFO = {
    "iso": ISO.name,
    "iso_sha256": sha256(ISO),
    "iso_size_mib": round(ISO.stat().st_size / 2**20, 1),
    "kernel": (OUT / "kernel.release").read_text().strip() if (OUT / "kernel.release").exists() else "unknown",
    "memory_mib": 1024,
    "cpus": 2,
}


class Handler(SimpleHTTPRequestHandler):
    server_version = "riven-sim"

    def log_message(self, fmt: str, *args) -> None:  # quiet: only errors
        if args and str(args[1]).startswith(("4", "5")):
            sys.stderr.write("%s %s\n" % (self.address_string(), fmt % args))

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; connect-src 'self' ws://127.0.0.1:* ws://localhost:*; "
                         "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'")
        super().end_headers()

    def translate_path(self, path: str) -> str:
        url = urlparse(path).path
        if url == "/mark.svg":
            return str(HERE.parent / "assets" / "branding" / "riven-mark.svg")
        if url.startswith("/novnc/"):
            root, rel = NOVNC, url[len("/novnc/"):]
        else:
            root, rel = WEB, url.lstrip("/") or "index.html"
        target = (root / rel).resolve()
        if root.resolve() not in target.parents and target != root.resolve():
            return str(WEB / "__missing__")  # path traversal attempt -> 404
        return str(target)

    def _json(self, data, code=HTTPStatus.OK) -> None:
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        url = urlparse(self.path)
        if url.path == "/api/status":
            return self._json({**VM_INSTANCE.status(), "machine": MACHINE_INFO})
        if url.path == "/api/serial":
            offset = int(parse_qs(url.query).get("offset", ["0"])[0])
            data = SERIAL.read_bytes() if SERIAL.exists() else b""
            if offset > len(data):
                offset = 0  # VM restarted, log truncated
            return self._json({"offset": len(data), "text": data[offset:].decode(errors="replace")})
        if url.path == "/api/history":
            hist = OUT / "test-results" / "history.log"
            lines = hist.read_text().splitlines()[-12:] if hist.exists() else []
            return self._json({"lines": lines})
        return super().do_GET()

    def do_POST(self) -> None:
        if self.headers.get("X-Riven-Sim") != "1":
            return self._json({"error": "missing X-Riven-Sim header"}, HTTPStatus.FORBIDDEN)
        length = int(self.headers.get("Content-Length") or 0)
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
            path = urlparse(self.path).path
            if path == "/api/start":
                VM_INSTANCE.start(body.get("firmware", "bios"))
            elif path == "/api/stop":
                VM_INSTANCE.stop()
            elif path == "/api/reset":
                VM_INSTANCE.monitor("system_reset")
            elif path == "/api/keys":
                keys = str(body.get("keys", ""))
                if not KEY_RE.match(keys):
                    raise ValueError("invalid key combination")
                VM_INSTANCE.monitor(f"sendkey {keys}")
            else:
                return self._json({"error": "unknown endpoint"}, HTTPStatus.NOT_FOUND)
        except (ValueError, RuntimeError, OSError) as e:
            return self._json({"error": str(e)}, HTTPStatus.BAD_REQUEST)
        return self._json({**VM_INSTANCE.status(), "machine": MACHINE_INFO})


def main() -> None:
    mimetypes.add_type("text/javascript", ".js")
    server = ThreadingHTTPServer((HOST, HTTP_PORT), Handler)

    def shutdown(*_):
        VM_INSTANCE.stop()
        sys.exit(0)

    signal.signal(signal.SIGTERM, shutdown)
    signal.signal(signal.SIGINT, shutdown)
    if os.environ.get("RIVEN_SIM_AUTOSTART", "1") == "1":
        VM_INSTANCE.start("bios")
    print(f"RIVEN simulator: http://localhost:{HTTP_PORT}/  (VM accel: {VM_INSTANCE.accel})", flush=True)
    try:
        server.serve_forever()
    finally:
        VM_INSTANCE.stop()


if __name__ == "__main__":
    main()
