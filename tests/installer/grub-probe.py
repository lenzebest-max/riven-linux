#!/usr/bin/env python3
"""Boot an installed RIVEN test disk (UEFI) on a throw-away overlay and look at GRUB:
screenshots over time, then a key, then the GRUB console with a few commands.
    grub-probe.py <disk.qcow2> <vars.fd> <outdir> [console commands | @shot | @key K | @wait S ...]
The original disk is never written (qcow2 overlay)."""
import os, socket, subprocess, sys, time

disk, vars_fd, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
ov = os.path.join(out, "overlay.qcow2")
subprocess.run(["qemu-img", "create", "-q", "-f", "qcow2", "-F", "qcow2", "-b", os.path.abspath(disk), ov], check=True)
vcopy = os.path.join(out, "vars.fd")
subprocess.run(["cp", "-f", vars_fd, vcopy], check=True)
mon = os.path.join(out, "mon.sock")
code = "/usr/share/OVMF/OVMF_CODE_4M.fd"
q = subprocess.Popen(["qemu-system-x86_64", "-machine", "q35", "-accel", "tcg,thread=multi", "-cpu", "Nehalem-v2",
    "-smp", "4", "-m", "4096", "-drive", f"if=pflash,format=raw,readonly=on,file={code}",
    "-drive", f"if=pflash,format=raw,file={vcopy}", "-device", "virtio-vga", "-display", "none",
    "-drive", f"file={ov},if=virtio,format=qcow2,cache=unsafe", "-serial", f"file:{out}/serial.log",
    "-monitor", f"unix:{mon},server,nowait"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    start_new_session=True)

def cmd(c):
    s = socket.socket(socket.AF_UNIX); s.settimeout(5); s.connect(mon); time.sleep(0.2); s.recv(4096)
    s.sendall((c + "\n").encode()); time.sleep(0.5); s.recv(4096); s.close()

def shot(name):
    cmd(f"screendump {out}/{name}.png -f png"); time.sleep(1)
    print(name, os.path.getsize(f"{out}/{name}.png"), flush=True)

def text(t):
    keys = {" ": "spc", "$": "shift-4", "=": "equal", "-": "minus", ".": "dot", "/": "slash", "_": "shift-minus", "(": "shift-9", ")": "shift-0", ",": "comma", "\"": "shift-apostrophe", "|": "shift-backslash"}
    for ch in t:
        k = keys.get(ch, ch)
        cmd("sendkey " + (("shift-" + ch.lower()) if ch.isupper() else k))

try:
    time.sleep(28)
    for i in range(2):          # ~28 s, 38 s, ... : does the countdown bar appear and move?
        shot(f"t{i}")
        time.sleep(10)
    cmd("sendkey c"); time.sleep(8)
    for line in (sys.argv[4:] or ["set"]):    # GRUB console commands; "@shot" takes a screenshot
        if line == "@shot":
            shot(f"cmd-{time.monotonic():.0f}")
        elif line.startswith("@key "):
            cmd("sendkey " + line[5:]); time.sleep(4)
        elif line.startswith("@wait "):
            time.sleep(int(line[6:]))
        else:
            text(line); cmd("sendkey ret"); time.sleep(5)
finally:
    q.terminate(); q.wait()
