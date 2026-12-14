#!/usr/bin/env node
// Build-time check of the Store's "Windows apps" catalog (needs internet).
//   node desktop/store/check-catalog.mjs [--names]
// Every Flathub id must exist on flathub.org (api/v2/appstream/<id>), every Debian id must be a
// package in trixie (ftp-master madison API), every "try" in not-on-linux.json must point at a
// catalog entry or a RIVEN app, and every "web" address must still exist.
// Exit 0 = all found, 1 = missing ids (listed), 2 = could not check.
// --names also prints each Windows name next to Flathub's own name, to spot a wrong id.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const apps = JSON.parse(readFileSync(join(here, "windows-apps.json"), "utf8"));
const notOn = JSON.parse(readFileSync(join(here, "not-on-linux.json"), "utf8"));
const showNames = process.argv.includes("--names");

// RIVEN's own apps (shipped with the system; the Store opens them instead of installing).
const RIVEN = new Set(["org.riven.notepad", "org.riven.explorer", "org.riven.photos", "org.riven.paint", "org.riven.calculator",
    "org.riven.snipping", "org.riven.picsart", "org.riven.pdf", "org.riven.archive", "org.riven.code", "org.riven.camera",
    "org.riven.phone", "org.riven.remote", "org.riven.disks", "org.riven.diskusage", "org.riven.charmap",
    "org.riven.music", "org.riven.clock", "org.riven.security", "org.riven.games", "org.riven.control",
    "org.riven.solitaire", "org.riven.minesweeper", "org.riven.mahjong", "org.riven.sudoku"]);

const problems = [];
const ids = new Set();
for (const a of apps) {
    for (const k of ["windows", "id", "source", "category", "sendsData"])
        if (a[k] === undefined || a[k] === "") problems.push(`${a.windows || a.id}: no "${k}"`);
    if (ids.has(a.id)) problems.push(`${a.id}: listed twice`);
    ids.add(a.id);
    if (a.source !== "flathub" && a.source !== "debian") problems.push(`${a.id}: source must be flathub or debian`);
    // "app": the menu entry (desktop id without .desktop) of an app that comes with RIVEN: the Store opens it
    if (a.app !== undefined && !/^[A-Za-z0-9_.-]+$/.test(a.app)) problems.push(`${a.id}: bad "app"`);
}
for (const n of notOn) {
    for (const t of n.try || [])
        if (!ids.has(t) && !RIVEN.has(t)) problems.push(`not-on-linux "${n.windows}": try "${t}" is not in the catalog or a RIVEN app`);
    // "web": opened in the browser (the web version, or with "site": true the maker's Linux download page)
    if (n.web !== undefined && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/.test(n.web)) problems.push(`not-on-linux "${n.windows}": web must be an https address`);
    if (n.site && !n.web) problems.push(`not-on-linux "${n.windows}": site needs a web address`);
}

async function get(url) {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const r = await fetch(url, { headers: { "User-Agent": "riven-store-catalog-check" }, signal: AbortSignal.timeout(20000) });
            return { status: r.status, body: await r.text() };
        } catch (e) {
            if (attempt === 2) return { status: 0, body: String(e) };
            await new Promise(res => setTimeout(res, 1000 * (attempt + 1)));
        }
    }
}

async function check(a) {
    if (a.source === "flathub") {
        const r = await get(`https://flathub.org/api/v2/appstream/${encodeURIComponent(a.id)}`);
        if (r.status === 404 || r.status === 410) return { a, missing: `HTTP ${r.status}` };
        if (r.status !== 200) return { a, unreachable: r.status ? `HTTP ${r.status}` : r.body };
        let info = null;
        try { info = JSON.parse(r.body) } catch { return { a, missing: "not JSON" } }
        if (!info || !info.name) return { a, missing: "no appstream data" };
        return { a, name: info.name, eol: info.is_eol ? "marked end of life on Flathub" : null };
    }
    // Debian's archive API (packages.debian.org now answers scripts with a bot challenge page)
    const r = await get(`https://api.ftp-master.debian.org/madison?package=${encodeURIComponent(a.id)}&s=trixie&text=on`);
    if (r.status === 0) return { a, unreachable: r.body };
    if (r.status !== 200) return { a, unreachable: `HTTP ${r.status}` };
    if (!r.body.split("\n").some(l => l.split("|")[0].trim() === a.id && /amd64|all/.test(l.split("|")[3] || "")))
        return { a, missing: "not in Debian trixie" };
    return { a, name: `Debian package ${a.id}` };
}

// "web" addresses in not-on-linux.json: only a page that is gone (404/410) counts as missing; sites that
// refuse scripts (403, bot checks) are fine.
async function checkWeb(n) {
    const r = await get(n.web);
    if (!r.status || r.status === 429 || r.status >= 500)
        return { a: { windows: n.windows, source: "web", id: n.web }, unreachable: r.status ? `HTTP ${r.status}` : r.body };
    if (r.status === 404 || r.status === 410) return { a: { windows: n.windows, source: "web", id: n.web }, missing: `HTTP ${r.status}` };
    return { a: { windows: n.windows, source: "web", id: n.web }, web: true };
}

const results = [];
const queue = apps.map(a => () => check(a)).concat(notOn.filter(n => n.web).map(n => () => checkWeb(n)));
await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) results.push(await queue.shift()());
}));
const webCount = results.filter(r => r.web || r.a.source === "web").length;

const unreachable = results.filter(r => r.unreachable);
const missing = results.filter(r => r.missing);
const eol = results.filter(r => r.eol);
if (showNames)
    for (const r of results.filter(r => r.name).sort((x, y) => x.a.windows.localeCompare(y.a.windows)))
        console.log(`${r.a.windows.padEnd(30)} ${r.a.id.padEnd(55)} ${r.name}`);
for (const r of eol) console.log(`end of life: ${r.a.windows} (${r.a.id}): ${r.eol}`);
console.log(`checked ${apps.length} apps (${apps.filter(a => a.source === "flathub").length} Flathub, ${apps.filter(a => a.source === "debian").length} Debian), ${notOn.length} not-on-Linux entries, ${webCount} web addresses`);
for (const p of problems) console.log(`catalog: ${p}`);
for (const r of missing) console.log(`MISSING: ${r.a.windows} (${r.a.source} ${r.a.id}): ${r.missing}`);
for (const r of unreachable) console.log(`could not check: ${r.a.windows} (${r.a.id}): ${r.unreachable}`);
if (unreachable.length) { console.log("Some catalog entries could not be checked. Retry when the services are reachable."); process.exit(2) }
if (missing.length || problems.length || eol.length) { console.log(`${missing.length} missing, ${eol.length} end of life, ${problems.length} catalog problems`); process.exit(1) }
console.log("0 missing");
