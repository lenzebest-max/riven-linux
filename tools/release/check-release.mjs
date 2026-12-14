#!/usr/bin/env node
// Release consistency check: every public document must agree with beta/release.json.
//   node tools/release/check-release.mjs [--root DIR] [--discord DIR] [--links] [--github]
// --root     repository root to check (default: this checkout; use the public snapshot before a push)
// --discord  riven-discord checkout: also checks content/knowledge.json
// --links    fetch every https link in the checked files (HEAD, then GET) and report broken ones
// --github   compare the GitHub release assets (names + sizes) with release.json (needs `gh`)
// Exit code 1 on any failure. No network access unless --links or --github is given.
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const root = opt("--root") || join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const discord = opt("--discord");
const rel = JSON.parse(readFileSync(join(root, "beta/release.json"), "utf8"));
let fails = 0;
const fail = (m) => { fails++; console.log("FAIL " + m); };
const pass = (m) => console.log("ok   " + m);

// Which facts must appear where. Only files that exist in the checked tree are required.
const must = {
  "README.md": [rel.tag],
  "RELEASE.md": [rel.iso.sha256, rel.iso.bytes.toLocaleString("en-US"), ...rel.iso.parts.map((p) => p.name)],
  "website/index.html": [rel.iso.sha256, String(rel.iso.bytes)],
  "beta/KNOWN-ISSUES.md": [rel.tag, rel.build],
  "beta/BETA-TESTER-GUIDE.md": [rel.iso.sha256, rel.iso.bytes.toLocaleString("en-US"), rel.tag],
  "CHANGELOG.md": [rel.version, rel.iso.sha256],
};
const checked = [];
for (const [f, facts] of Object.entries(must)) {
  const p = join(root, f);
  if (!existsSync(p)) { console.log(`skip ${f} (not in this tree)`); continue; }
  const s = readFileSync(p, "utf8"); checked.push([f, s]);
  const missing = facts.filter((x) => !s.includes(x));
  missing.length ? fail(`${f} lacks: ${missing.join(", ")}`) : pass(`${f} matches release.json`);
}
// Nothing public may still carry placeholders or an unpublished download name.
for (const [f, s] of checked) {
  const bad = s.match(/TODO-[a-z-]+|example\.invalid|riven-1\.0\.0-public-beta1-usb\.zip/g);
  if (bad) fail(`${f} still has placeholder(s): ${[...new Set(bad)].join(", ")}`);
}
// A stage that isn't "published" must not be described as available.
if (rel.stage !== "published") {
  for (const [f, s] of checked) if (/now available|is available to download/i.test(s)) fail(`${f} announces availability but stage=${rel.stage}`);
}
if (discord) {
  const k = join(discord, "content/knowledge.json");
  const s = readFileSync(k, "utf8"); checked.push(["discord knowledge.json", s]);
  const facts = [rel.iso.sha256, rel.tag, ...rel.iso.parts.map((p) => p.name)];
  const missing = facts.filter((x) => !s.includes(x));
  missing.length ? fail(`discord knowledge.json lacks: ${missing.join(", ")}`) : pass("discord knowledge.json matches release.json");
  const cfg = join(discord, "config/release.json");
  if (existsSync(cfg)) {
    const c = JSON.parse(readFileSync(cfg, "utf8"));
    if (rel.stage === "published" && c.publiclyAvailable !== true) fail("discord config/release.json says publiclyAvailable=false but the build is published");
    if (c.download && c.download.sha256 && c.download.sha256 !== rel.iso.sha256) fail("discord config/release.json has a different sha256");
  }
}
if (args.includes("--github")) {
  try {
    const out = execFileSync("gh", ["release", "view", rel.tag, "-R", rel.repo, "--json", "assets,isPrerelease"], { encoding: "utf8" });
    const r = JSON.parse(out); const have = new Map(r.assets.map((a) => [a.name, a.size]));
    for (const p of rel.iso.parts) have.get(p.name) === p.bytes ? pass(`GitHub asset ${p.name} ${p.bytes} bytes`) : fail(`GitHub asset ${p.name}: expected ${p.bytes}, got ${have.get(p.name)}`);
    have.has("SHA256SUMS.txt") ? pass("GitHub asset SHA256SUMS.txt") : fail("GitHub release lacks SHA256SUMS.txt");
    if (!r.isPrerelease) fail("GitHub release is not marked pre-release (beta builds must be)");
  } catch (e) { fail("gh release view failed: " + e.message.split("\n")[0]); }
}
if (args.includes("--links")) {
  const urls = new Set();
  for (const [, s] of checked) for (const m of s.matchAll(/https:\/\/[^\s)"'<>`\]]+/g)) urls.add(m[0].replace(/[.,;:]+$/, ""));
  const skip = /localhost|127\.0\.0\.1|example\.(com|org)|10\.0\.2\.2|pool\.example|github\.com\/[^/]+\/[^/]+\/(issues\/new|security\/advisories\/new)/;
  for (const u of [...urls].filter((u) => !skip.test(u)).sort()) {
    let code = 0;
    for (const method of ["HEAD", "GET"]) {
      try { const r = await fetch(u, { method, redirect: "follow", signal: AbortSignal.timeout(20000) }); code = r.status; if (r.ok) break; }
      catch { code = -1; }
    }
    code >= 200 && code < 400 ? pass(`link ${code} ${u}`) : fail(`link ${code} ${u}`);
  }
}
console.log(fails ? `\n${fails} problem(s)` : "\nall release facts consistent");
process.exit(fails ? 1 : 0);
