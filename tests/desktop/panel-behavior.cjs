const assert = require("node:assert/strict")
const {read, handlers} = require("./qml-helpers")
const vm = require("node:vm")
const test = require("node:test")
const clipboard = read("qml/Clipboard")
function panel() {
    const calls = []
    return handlers(clipboard, ["moveSelection", "copySelection", "deleteSelection"], {
        calls, selected: 0, emojiIndex: 0, emojiTab: false, search: {text: ""},
        shown: [{index: 3}, {index: 7}], emojiShown: [["a"], ["b"]],
        Clipboard: {remove: i => calls.push(i), copy: i => calls.push(i)},
        Shell: {closePanels() {}}, pickEmoji: e => calls.push(e)
    })
}
test("Delete never removes history from emoji or a text search", () => {
    const p = panel(), event = {}
    p.emojiTab = true
    p.deleteSelection(event)
    assert.equal(event.accepted, false)
    p.moveSelection(10)
    p.copySelection()
    p.emojiTab = false
    p.search.text = "abc"
    p.deleteSelection(event)
    assert.equal(event.accepted, false)
    assert.deepEqual(p.calls, ["b"])
})
test("selection stays valid after deleting the last row and clearing", () => {
    const p = panel()
    const clamp = clipboard.match(/onShownChanged: (.+)/)[1]
    p.moveSelection(1)
    p.deleteSelection({})
    p.shown.pop()
    vm.runInContext(clamp, p)
    p.copySelection()
    p.shown = []
    vm.runInContext(clamp, p)
    p.moveSelection(1)
    p.copySelection()
    p.deleteSelection({})
    assert.equal(p.selected, 0)
    assert.deepEqual(p.calls, [7, 3])
})
test("calendar fits full weeks including leap February and six-week months", () => {
    const source = read("qml/NotificationCenter")
    const formulas = [...source.matchAll(/property int (firstDow|days|weekCount): (.+)/g)]
    for (const [year, month, days, weeks] of [[2021,1,28,4],[2024,1,29,5],[2025,2,31,6]]) {
        const ctx = vm.createContext({win: {month: new Date(year, month, 1)}})
        for (const [,name,expr] of formulas) ctx[name] = vm.runInContext(expr,ctx)
        assert.equal(ctx.days, days)
        assert.equal(ctx.weekCount, weeks)
    }
})
