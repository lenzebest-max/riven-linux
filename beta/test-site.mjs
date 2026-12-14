import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const html = readFileSync(new URL('./site/index.html',import.meta.url),'utf8').replaceAll('\r\n','\n');
for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes('id="'+id+'"'),id);
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.ok(html.includes("script-src 'sha256-"+createHash('sha256').update(script).digest('base64')+"'"));
const checks = [...html.matchAll(/<label>([^<]+)<select>/g)].map(([,textContent])=>({
    parentElement:{firstChild:{textContent}},value:'Untested'
}));
assert.equal(checks.length,5);
const fields = {notes:{value:'Display flicker'},build:{value:'Beta 1'},save:{},count:{}};
let file;
const doc = {
    getElementById:id=>fields[id],querySelectorAll:()=>checks,
    createElement:()=>({click(){file=this.href}})
};
new Function('document','URL','setTimeout',script)(doc,{createObjectURL:blob=>blob},()=>{});
checks[0].value='Failed';
checks[0].onchange();
assert.match(fields.count.textContent,/1 failed.*4 left/);
fields.save.onclick();
const report = await file.text();
for (const part of ['Beta 1','Display flicker','launcher - Failed']) assert.ok(report.includes(part));
console.log('All local links, script hash, checklist and report content passed');
