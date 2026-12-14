// RIVEN simulator front end: noVNC view of the QEMU VM + live status panels.
import RFB from "/novnc/core/rfb.js";

const $ = (id) => document.getElementById(id);
const RING = ["◜", "◝", "◞", "◟"];
const GLYPHS = "◯◜◝◞◟·◦●›─01";

let rfb = null;
let wsPort = null;
let running = false;
let firmware = "bios";
let serialOffset = 0;
let lastUptime = 0;
let busy = false;

// ---- API -----------------------------------------------------------------------
async function api(path, body) {
  const opts = body === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Riven-Sim": "1" },
    body: JSON.stringify(body),
  };
  const res = await fetch(path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

// ---- Signature motions (DESIGN_SYSTEM.md §6) ----------------------------------------
function decryptReveal(el) {
  const final = el.dataset.text;
  const start = performance.now();
  let done = false;
  const step = () => {
    if (done) return;
    const t = Math.min(1, (performance.now() - start) / 240);
    const settled = Math.floor(final.length * t);
    el.textContent = [...final].map((c, i) =>
      i < settled || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join("");
    if (t < 1) requestAnimationFrame(step); else done = true;
  };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(step);
  // Frame timing is not guaranteed (throttled tabs, headless): always land on the final text.
  setTimeout(() => { done = true; el.textContent = final; }, 400);
}

let ringTimer = null;
function overlay(text, { spinner = true, power = false } = {}) {
  $("overlay").classList.remove("hidden");
  $("overlay-text").textContent = text;
  $("overlay-power").hidden = !power;
  $("overlay").querySelector(".ring").hidden = !spinner;
  clearInterval(ringTimer);
  if (spinner) {
    let i = 0;
    ringTimer = setInterval(() => { $("overlay").querySelector(".ring span").textContent = RING[i++ % 4]; }, 120);
  }
}
function hideOverlay() { clearInterval(ringTimer); $("overlay").classList.add("hidden"); }

// ---- VNC ---------------------------------------------------------------------------------
function connect() {
  if (rfb || !running || !wsPort) return;
  overlay("connecting to display…");
  rfb = new RFB($("screen"), `ws://${location.hostname}:${wsPort}`, { shared: true });
  rfb.scaleViewport = true;
  rfb.focusOnClick = true;
  rfb.background = "#000000";
  rfb.addEventListener("connect", () => { hideOverlay(); $("screen").focus(); });
  rfb.addEventListener("disconnect", () => {
    rfb = null;
    if (running) { overlay("display reconnecting…"); setTimeout(connect, 800); }
  });
}
function disconnect() { if (rfb) { const r = rfb; rfb = null; r.disconnect(); } }

// ---- Rendering -------------------------------------------------------------------------
function fmtUptime(s) {
  const m = Math.floor(s / 60), sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function render(st) {
  running = st.running;
  wsPort = st.ws_port;
  firmware = st.firmware;

  // A shorter uptime than last time means the VM was restarted: start the serial log over.
  if (st.uptime < lastUptime) { serialOffset = 0; $("serial").textContent = ""; }
  lastUptime = st.uptime;

  const pill = $("pill");
  pill.className = "pill " + (running ? "on" : "off");
  $("pill-text").textContent = running
    ? `running · ${st.firmware} · ${st.accel} · ${fmtUptime(st.uptime)}`
    : "powered off";

  document.querySelectorAll(".seg-btn").forEach((b) =>
    b.setAttribute("aria-checked", String(b.dataset.fw === firmware)));
  $("btn-power").textContent = running ? "Power off" : "Power on";
  $("btn-power").classList.toggle("danger", running);
  for (const id of ["btn-reset", "btn-cad"]) $(id).disabled = !running || busy;
  $("btn-power").disabled = busy;

  const bs = $("boot-state");
  bs.className = "boot-state " + (st.boot === "ok" ? "ok" : st.boot === "fail" ? "fail" : "");
  bs.textContent = !running ? "—"
    : st.boot === "ok" ? "RIVEN_BOOT_OK · all self-tests passed"
    : st.boot === "fail" ? "RIVEN_BOOT_FAIL"
    : "booting…";

  const tests = $("tests");
  if (tests.childElementCount !== st.selftests.length) {
    tests.replaceChildren(...st.selftests.map((t) => {
      const li = document.createElement("li");
      li.className = t.result.toLowerCase();
      li.textContent = t.name;
      li.title = `${t.name}: ${t.result}`;
      return li;
    }));
  }

  const m = st.machine;
  const rows = [
    ["kernel", m.kernel], ["image", m.iso], ["size", `${m.iso_size_mib} MiB`],
    ["sha256", m.iso_sha256.slice(0, 16) + "…"], ["cpu / ram", `${m.cpus} vCPU · ${m.memory_mib} MiB`],
    ["firmware", st.firmware === "uefi" ? "OVMF (UEFI)" : "SeaBIOS (legacy)"],
    ["accel", st.accel === "kvm" ? "KVM" : "TCG (software emulation)"],
  ];
  $("machine").replaceChildren(...rows.flatMap(([k, v]) => {
    const dt = document.createElement("dt"); dt.textContent = k;
    const dd = document.createElement("dd"); dd.textContent = v;
    if (k === "sha256") dd.title = m.iso_sha256;
    return [dt, dd];
  }));

  if (running) connect();
  else { disconnect(); overlay("virtual machine is powered off", { spinner: false, power: true }); }
}

function appendSerial(text) {
  if (!text) return;
  const pre = $("serial");
  const atBottom = pre.scrollTop + pre.clientHeight >= pre.scrollHeight - 8;
  for (const line of text.split(/(?<=\n)/)) {
    const span = document.createElement("span");
    span.textContent = line;
    if (/SELFTEST PASS|RIVEN_BOOT_OK/.test(line)) span.className = "ok";
    else if (/SELFTEST FAIL|RIVEN_BOOT_FAIL|panic/i.test(line)) span.className = "bad";
    else if (/riven:/.test(line)) span.className = "hl";
    pre.append(span);
  }
  if (atBottom) pre.scrollTop = pre.scrollHeight;
}

// ---- Polling -------------------------------------------------------------------------------
async function poll() {
  try {
    render(await api("/api/status"));
    const s = await api(`/api/serial?offset=${serialOffset}`);
    if (s.offset < serialOffset) $("serial").textContent = "";
    appendSerial(s.text);
    serialOffset = s.offset;
  } catch (e) {
    $("pill").className = "pill off";
    $("pill-text").textContent = "simulator server unreachable";
  }
}

async function loadHistory() {
  try {
    const { lines } = await api("/api/history");
    $("history").replaceChildren(...lines.reverse().slice(0, 6).map((l) => {
      const mode = (l.match(/mode=(\S+)/) || [])[1];
      const result = (l.match(/result=(\S+)/) || [])[1];
      const secs = (l.match(/seconds=(\S+)/) || [])[1];
      // The negative test boots a deliberately broken image: FAIL is the pass condition.
      const negative = mode === "negative";
      const li = document.createElement("li");
      li.innerHTML = "<span></span><span></span>";
      li.children[0].textContent = negative ? `negative test · ${secs}s` : `${mode} · ${secs}s`;
      li.children[1].textContent = negative && result === "FAIL" ? "FAIL (expected)" : result;
      li.children[1].className = negative && result === "FAIL" ? "r-PASS" : `r-${result}`;
      li.title = l;
      return li;
    }));
  } catch { /* history is optional */ }
}

// ---- Actions ---------------------------------------------------------------------------------
async function act(fn, label) {
  if (busy) return;
  busy = true;
  try {
    if (label) overlay(label);
    render(await fn());
  } catch (e) {
    overlay(`error: ${e.message}`, { spinner: false, power: !running });
  } finally {
    busy = false;
  }
}

const powerOn = (fw = firmware) => act(() => api("/api/start", { firmware: fw }), `powering on (${fw})…`);

$("btn-power").addEventListener("click", () =>
  running ? act(() => { disconnect(); return api("/api/stop", {}); }, "powering off…") : powerOn());
$("overlay-power").addEventListener("click", () => powerOn());
$("btn-reset").addEventListener("click", () => act(() => api("/api/reset", {})));
$("btn-cad").addEventListener("click", () => act(() => api("/api/keys", { keys: "ctrl-alt-delete" })));
$("btn-full").addEventListener("click", () => $("screen").parentElement.requestFullscreen?.());
document.querySelectorAll(".seg-btn").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.fw === firmware && running) return;
  disconnect();
  powerOn(b.dataset.fw);
}));

// The scan tick lights up after 13.37 s of hovering. Nothing else.
let tickTimer;
$("wordmark").addEventListener("mouseenter", () => decryptReveal($("wordmark")));
document.querySelector(".tick").addEventListener("mouseenter", (e) => {
  tickTimer = setTimeout(() => e.target.classList.add("lit"), 13370);
});
document.querySelector(".tick").addEventListener("mouseleave", () => clearTimeout(tickTimer));

decryptReveal($("wordmark"));
overlay("starting virtual machine…");
poll();
loadHistory();
setInterval(poll, 1000);
setInterval(loadHistory, 15000);
