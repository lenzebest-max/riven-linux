// Real-time browser test for the RIVEN simulator page (Windows host).
// Launches headless Edge/Chrome with the DevTools protocol, loads the page,
// waits for the VM display to connect, then asserts on DOM state and saves a
// screenshot. Usage: node tests/sim/browser-check.mjs <screenshot.png> [url]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "sim-check.png";
const url = process.argv[3] ?? "http://localhost:7700/";
const browsers = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];
const exe = browsers.find(existsSync);
if (!exe) { console.error("no Edge/Chrome found"); process.exit(2); }

const port = 9333;
const profile = mkdtempSync(join(tmpdir(), "riven-sim-check-"));
const browser = spawn(exe, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`, "--window-size=1600,940", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let target;
for (let i = 0; i < 50 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); }
  catch { await sleep(200); }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
const consoleErrors = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === "Runtime.exceptionThrown") consoleErrors.push(msg.params.exceptionDetails.text);
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error")
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
});
const cdp = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, returnByValue: true })).result.result.value;

await cdp("Runtime.enable");
await cdp("Page.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: 1600, height: 940, deviceScaleFactor: 1, mobile: false });
await cdp("Page.navigate", { url });

// Wait (real time) for the noVNC canvas to receive pixels and the boot to finish.
let state;
for (let i = 0; i < 90; i++) {
  await sleep(1000);
  state = await evaluate(`({
    overlayHidden: document.getElementById("overlay").classList.contains("hidden"),
    canvas: !!document.querySelector("#screen canvas"),
    pill: document.getElementById("pill-text").textContent,
    boot: document.getElementById("boot-state").textContent,
    tests: document.querySelectorAll("#tests li.pass").length,
    wordmark: document.getElementById("wordmark").textContent,
  })`);
  if (state.overlayHidden && state.canvas && state.tests === 14) break;
}
const shot = await cdp("Page.captureScreenshot", { format: "png" });
writeFileSync(out, Buffer.from(shot.result.data, "base64"));
ws.close();
browser.kill();

const checks = [
  ["display connected (overlay hidden, canvas present)", state.overlayHidden && state.canvas],
  ["VM reported running", /running/i.test(state.pill)],
  ["boot OK shown", state.boot.startsWith("RIVEN_BOOT_OK")],
  ["14 self-tests passed", state.tests === 14],
  ["wordmark settled", state.wordmark === "R I V E N"],
  ["no page errors", consoleErrors.length === 0],
];
for (const [name, okay] of checks) console.log(`${okay ? "PASS" : "FAIL"}  ${name}`);
if (consoleErrors.length) console.log("page errors:", consoleErrors);
console.log(JSON.stringify(state));
process.exit(checks.every(([, okay]) => okay) ? 0 : 1);
