const assert = require("node:assert/strict")
const test = require("node:test")
const {read, handlers} = require("./qml-helpers")

function sidebar() {
    const filtered = [{id:"system"}, {id:"display"}]
    return handlers(read("control/Main"), ["step", "acceptSearch"], {
        filtered, navRows: [{hdr:"Settings"}, ...filtered], current:"system",
        keyboardChoice:"", drawer:true, ListView:{Contain:1},
        nav:{positionViewAtIndex(i) { this.row = i }}
    })
}
test("Enter keeps the arrow selection and scrolls past section headers", () => {
    const s = sidebar()
    s.step(1)
    assert.equal(s.nav.row, 2)
    s.acceptSearch()
    assert.equal(s.current, "display")
    assert.equal(s.drawer, false)
})
test("fresh queries choose the first match and empty results keep the drawer open", () => {
    const s = sidebar()
    s.current = "display"
    s.acceptSearch()
    assert.equal(s.current, "system")
    s.drawer = true
    s.filtered = []
    s.acceptSearch()
    assert.equal(s.drawer, true)
})
test("Task Manager drops a hidden or exited process and its pending confirmation", () => {
    const s = handlers(read("control/ProcessesPage"), ["validateSelection"], {
        selectedPid:42, selectedName:"editor", confirmKill:true,
        Processes:{containsProcess:(pid,name) => pid === 42 && name === "editor"}
    })
    s.validateSelection()
    assert.equal(s.selectedPid, 42)
    s.Processes.containsProcess = () => false
    s.validateSelection()
    assert.equal(s.selectedPid, -1)
    assert.equal(s.confirmKill, false)
})
