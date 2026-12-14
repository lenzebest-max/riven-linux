const assert = require("node:assert/strict")
const test = require("node:test")
const vm = require("node:vm")
const {read, handlers} = require("./qml-helpers")
const music = handlers(read("apps/music/Main"), ["lineAt", "nextIndex"], {})
test("lyrics follow backward seeks, duplicate timestamps and the lead-in", () => {
    const lines = [{t: 500}, {t: 1000}, {t: 1000}, {t: 5000}]
    for (const pos of [0, 350, 1200, 8000, 349, 850])
        assert.equal(music.lineAt(lines, pos), lines.findLastIndex(l => l.t <= pos + 150))
    assert.equal(music.lineAt([], 10), -1)
})
test("shuffle stays in range without immediately repeating", () => {
    assert.equal(music.nextIndex(0, -1, true), -1)
    assert.equal(music.nextIndex(1, 0, true), 0)
    assert.equal(music.nextIndex(4, 3, false), 0)
    for (const rand of [0, 0.5, 0.999999]) {
        vm.runInContext("Math.random = () => " + rand, music)
        for (let i = -1; i < 7; i++) {
            const next = music.nextIndex(7, i, true)
            assert.ok(next >= 0 && next < 7 && next !== i)
        }
    }
})
const display = read("control/DisplayPage")
function preview() {
    const p = handlers(display, ["guarded", "keep", "revertNow", "updateCountdown"], {
        revertAction: null, revertTimer: {restart() {}, stop() {}}, time: 0, changes: []
    })
    p.Date = {now: () => p.time}
    for (const id of [1, 2]) p.guarded(() => p.changes.push(id), () => p.changes.push(-id))
    return p
}
test("a delayed display timer undoes changes in reverse order once", () => {
    const p = preview()
    p.time = 12500
    p.updateCountdown()
    assert.equal(p.revertLeft, 3)
    p.time = 20000
    p.updateCountdown()
    p.revertNow()
    assert.deepEqual(p.changes, [1,2,-2,-1])
})
test("leaving display settings restores unconfirmed changes only", () => {
    const destroy = display.match(/Component.onDestruction: (.+)/)[1]
    for (const keep of [true,false]) {
        const p = preview()
        if (keep) p.keep()
        vm.runInContext(destroy, p)
        assert.deepEqual(p.changes, keep ? [1,2] : [1,2,-2,-1])
    }
})
