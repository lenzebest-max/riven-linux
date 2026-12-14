# sim/: RIVEN Simulator

Runs the **real** RIVEN ISO in a QEMU virtual machine and shows it in your browser at
**http://localhost:7700/**. You can type into it, pick boot styles in the GRUB menu, switch
between BIOS and UEFI, reset or power-cycle it, and watch the self-tests and serial console
live. It is a development tool and is not part of the OS image.

## Start

Build the ISO first (`build/riven-build all`). Then use either:

```powershell
# Windows: starts it in WSL and opens the browser. Keep the window open.
.\sim\start-riven-sim.ps1
```

```bash
# Linux / inside WSL
build/riven-build sim
```

Stop it with Ctrl+C; the VM stops with it.

## How it works

```
browser ──HTTP──▶ riven_sim.py (127.0.0.1:7700) ──spawns──▶ qemu-system-x86_64 ── boots RIVEN ISO
   │                   │  /api/status /api/serial ...           │  -serial file  (self-test lines)
   └──websocket───────────────────────────────────────────▶ QEMU VNC websocket (127.0.0.1:5717)
       (noVNC 1.7.0, pinned + sha256-verified)                  -monitor unix  (reset, keys)
```

- Listens on 127.0.0.1 only. WSL2 forwards localhost to Windows automatically.
- POST endpoints require the `X-Riven-Sim: 1` header, so other websites cannot drive the VM.
  Static paths are confined to `sim/web/` and noVNC (path traversal returns 404).
- No external requests: no CDN fonts or scripts.
- Without `/dev/kvm` the VM runs under TCG emulation. That is fine for the smoke image.

## Test

`node tests/sim/browser-check.mjs out.png` (Windows, simulator running) drives headless
Edge/Chrome in real time and asserts the display connected, the boot finished, all 14
self-tests are shown and the page threw no errors.

## Environment variables

`RIVEN_SIM_PORT` (7700), `RIVEN_SIM_WS_PORT` (5717), `RIVEN_SIM_VNC_DISPLAY` (17),
`RIVEN_SIM_AUTOSTART` (1 = boot the VM when the server starts).
