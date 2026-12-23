#!/usr/bin/env node
// Bakes website/release.json into website/index.html, so the page shows the same facts without JavaScript,
// and writes the matching .sha256 file.
//   node tools/release/sync-website.mjs           write
//   node tools/release/sync-website.mjs --check   only compare; exit code 1 if index.html is out of date
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "website");
const d = JSON.parse(readFileSync(join(site, "release.json"), "utf8"));
if (!/^[0-9a-f]{64}$/.test(d.iso.sha256) || !Number.isInteger(d.iso.bytes)) throw new Error("release.json: iso.sha256 or iso.bytes is not valid");
const all = { ...d, size: (d.iso.bytes / 1e9).toFixed(2) + " GB", bytesText: d.iso.bytes.toLocaleString("en-US") };
const get = (k) => k.split(".").reduce((o, p) => o?.[p], all) ?? "";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

const page = join(site, "index.html"), old = readFileSync(page, "utf8").replaceAll("\r\n", "\n");
let html = old
  .replace(/<(\w+)([^>]*?) data-r="([^"]+)"([^>]*)>[^<]*</g, (_, tag, a, k, b) => {
    const v = get(k);
    b = b.replace(/ hidden/, "") + (tag === "p" && !v ? " hidden" : "");
    return `<${tag}${a} data-r="${k}"${b}>${esc(v)}<`;
  })
  .replace(/data-r-href="([^"]+)" href="[^"]*"/g, (_, k) => `data-r-href="${k}" href="${esc(get(k))}"`)
  .replace(/(<ul[^>]* data-r-list="([^"]+)"[^>]*>)[\s\S]*?(\n *<\/ul>)/g, (_, a, k, z) =>
    a + (get(k) || []).map((x) => `\n        <li><strong>${esc(x.title)}</strong> ${esc(x.text)}</li>`).join("") + z)
  .replace(/data-iso-bytes="\d*"/, `data-iso-bytes="${d.iso.bytes}"`);

if (process.argv.includes("--check")) {
  console.log(html === old ? "ok   index.html matches release.json" : "FAIL index.html is out of date: run node tools/release/sync-website.mjs");
  process.exit(html === old ? 0 : 1);
}
writeFileSync(page, html);
writeFileSync(join(site, d.sha256File), `${d.iso.sha256}  ${d.iso.name}\n`);
console.log(`index.html and ${d.sha256File} now describe ${d.label}`);
