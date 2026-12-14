const fs = require("node:fs")
const vm = require("node:vm")
const assert = require("node:assert/strict")

function read(path) {
    return fs.readFileSync(__dirname + "/../../desktop/riven-shell/" + path + ".qml", "utf8")
}

// Execute multi-line QML functions with their dependencies supplied by the test.
function handlers(source, names, state) {
    const ctx = vm.createContext(state)
    for (const name of names) {
        const start = source.indexOf("function " + name + "(")
        assert.ok(start >= 0, name)
        const indent = source.slice(source.lastIndexOf("\n", start) + 1, start)
        const end = source.indexOf("\n" + indent + "}", start)
        assert.ok(end > start, name)
        vm.runInContext(source.slice(start, end + indent.length + 2), ctx)
    }
    return ctx
}
module.exports = {read, handlers}
