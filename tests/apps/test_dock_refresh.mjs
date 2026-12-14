import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const qml = readFileSync(new URL('../../desktop/riven-shell/qml/DockWeather.qml',import.meta.url),'utf8');
const root = {refreshId:0,on:true};
const requests = [];
class Request {
    static DONE = 4;
    open() {}
    send() { requests.push(this); }
    finish(status,responseText) {
        Object.assign(this,{readyState:4,status,responseText});
        this.onreadystatechange();
    }
}
for (const name of ['clearForecast','load']) {
    const method = qml.match(new RegExp('function '+name+'\\(\\) \\{[\\s\\S]*?\\n    \\}'))[0];
    root[name] = new Function('root','Settings','XMLHttpRequest','return '+method)(
        root,{weatherPlace:()=>({lat:40,lon:10})},Request);
}
const snow = '{"current":{"weather_code":75,"precipitation":2}}';
for (const [status,data] of [[503,''],[200,'{'],[200,'{"current":{}}']]) {
    root.load();
    requests.pop().finish(200,snow);
    assert.equal(root.live,'snow');
    root.load();
    requests.pop().finish(status,data);
    assert.equal(root.live,'clear');
    assert.equal(root.liveIntensity,0);
}
root.load();
root.load();
requests.pop().finish(200,snow);
requests.pop().finish(500,'');
assert.equal(root.live,'snow');
console.log('Dock refresh tests passed');
