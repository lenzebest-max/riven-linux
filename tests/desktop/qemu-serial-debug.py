#!/usr/bin/env python3
"""Boot the desktop ISO in QEMU and run diagnostic commands over the serial console.

Debugging aid for the desktop tests: the live image has a getty on ttyS0 and the
live user has no password, so we can log in over the virtual serial line and read
logs without rebuilding the image.

    qemu-serial-debug.py <iso> <wait-seconds> <command> [<command> ...]

Commands run as the live user `riven` (use `sudo` for root). Output goes to stdout.
"""
import os
import socket
import subprocess
import sys
import tempfile
import time

iso, wait = sys.argv[1], int(sys.argv[2])
commands = sys.argv[3:]
tmp = tempfile.mkdtemp(prefix="riven-serial-")
sock_path = os.path.join(tmp, "serial.sock")
if os.access("/dev/kvm", os.W_OK):
    accel = ["-accel", "kvm", "-cpu", "host"]
else:
    accel = ["-accel", "tcg,thread=multi", "-cpu", os.environ.get("RIVEN_QEMU_CPU", "Nehalem-v2")]
# Boot the ISO's kernel directly (no GRUB): the debug console needs console=ttyS0.
for name in ("vmlinuz", "initrd.img"):
    subprocess.run(["xorriso", "-osirrox", "on", "-indev", iso, "-extract", f"/live/{name}", os.path.join(tmp, name)],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
qemu = subprocess.Popen(
    ["qemu-system-x86_64", "-machine", "q35", *accel, "-smp", "4", "-m", "4096",
     "-device", "virtio-vga", "-display", "none", "-no-reboot", "-cdrom", iso, "-boot", "d",
     "-kernel", os.path.join(tmp, "vmlinuz"), "-initrd", os.path.join(tmp, "initrd.img"),
     "-append", "boot=live quiet splash riven.autologin=1 console=ttyS0,115200 console=tty0",
     "-device", "virtio-rng-pci", "-nic", "user,model=virtio-net-pci",
     "-serial", f"unix:{sock_path},server=on,wait=off", "-monitor", "none"],
    stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
for _ in range(100):
    if os.path.exists(sock_path):
        break
    time.sleep(0.1)
s = socket.socket(socket.AF_UNIX)
s.connect(sock_path)
s.settimeout(1)
buf = b""


def read_until(token, timeout):
    global buf
    end = time.time() + timeout
    while time.time() < end:
        try:
            chunk = s.recv(65536)
            if chunk:
                buf += chunk
        except socket.timeout:
            pass
        if token.encode() in buf:
            return True
    return False


try:
    if not read_until("riven login:", 400):
        print("no login prompt", file=sys.stderr)
        sys.exit(1)
    print(f"[debug] login prompt reached; waiting {wait}s for the session", flush=True)
    time.sleep(wait)
    buf = b""
    s.sendall(b"riven\n")
    read_until("$ ", 60)
    s.sendall(b"export TERM=dumb PS1='RIVENDBG$ '; stty -echo cols 250\n")
    read_until("RIVENDBG$ ", 30)
    for cmd in commands:
        buf = b""
        s.sendall((cmd + "\n").encode())
        read_until("RIVENDBG$ ", 120)
        out = buf.decode(errors="replace").replace("\r", "").replace("RIVENDBG$ ", "")
        print(f"===== {cmd}\n{out.rstrip()}", flush=True)
finally:
    qemu.kill()
    qemu.wait()
