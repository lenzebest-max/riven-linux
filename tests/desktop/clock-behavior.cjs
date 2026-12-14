const assert = require("node:assert/strict")
const {read, handlers} = require("./qml-helpers")
const vm = require("node:vm")
const test = require("node:test")
const source = read("apps/clock/Main")

// Run the QML handlers with deterministic elapsed time, including missed frames.
function clock(id, names, state) {
    const ctx = {...state, time: 0, rings: 0, qsTr: s => s}
    ctx.Clock = {elapsedMs: () => ctx.time, ringNow: () => ctx.rings++}
    const section = source.slice(source.indexOf("id: " + id))
    return handlers(section, names, ctx)
}
function timer() {
    return clock("timerTab", ["tick", "toggle", "reset"], {total: 60, remaining: 60, running: false, deadline: 0})
}
test("countdown catches up after a delay and rings once", () => {
    const c = timer()
    c.toggle()
    c.time = 10500
    c.tick()
    assert.equal(c.remaining, 49.5)
    c.time = 70000
    c.tick()
    c.tick()
    assert.equal(c.remaining, 0)
    assert.equal(c.rings, 1)
    c.toggle()
    assert.equal(c.deadline, 130000)
})
test("pause samples exact time and resume excludes paused interval", () => {
    const c = timer()
    c.toggle()
    c.time = 127
    c.toggle()
    c.time = 20127
    c.toggle()
    assert.equal(c.deadline, 80000)
    c.reset(300)
    c.time = 100000
    c.tick()
    assert.equal(c.rings, 0)
    assert.equal(c.remaining, 300)
})
test("stopwatch laps and stop use click time even without a repaint", () => {
    const c = clock("sw", ["sample", "toggle", "lapOrReset"], {running: false, ms: 0, started: 0, laps: []})
    c.toggle()
    for (let i = 1; i <= 12; ++i) {
        c.time = i * 137
        c.lapOrReset()
    }
    assert.equal(c.laps.length, 12)
    assert.equal(c.laps[0], 1644)
    c.time = 1900
    c.toggle()
    assert.equal(c.ms, 1900)
    c.time = 4000
    c.toggle()
    c.time = 4100
    c.toggle()
    assert.equal(c.ms, 2000)
    c.lapOrReset()
    assert.equal(c.laps.length, 0)
    assert.equal(c.ms, 0)
})
test("city search trims, normalizes and prevents duplicates", () => {
    const zones = [{city:"New York", id:"America/New_York"}, {city:"New Salem",id:"America/North_Dakota/New_Salem"}]
    const c = clock("win", ["findCities","addCity"], {cities:[zones[0].id], zones})
    assert.equal(c.findCities(" new ").length, 1)
    assert.equal(c.findCities("New_S")[0].id, zones[1].id)
    c.addCity(zones[0])
    c.addCity(undefined)
    assert.equal(c.cities.length, 1)
})
test("time differences keep partial hours and their sign", () => {
    const c = clock("win", ["difference"], {})
    vm.runInContext('String.prototype.arg = function(x) {return this.replace(/%[12]/, x)}', c)
    assert.equal(c.difference(345), "+5 h 45 min")
    assert.equal(c.difference(-210), "-3 h 30 min")
    assert.equal(c.difference(0), "Same time")
})
