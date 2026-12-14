const test = require("node:test")
const assert = require("node:assert/strict")
const {read, handlers} = require("./qml-helpers")
const Theme = handlers(read("ui/Theme"), ["panelWidth","dockClearance","windowExtent"], {})
const launcher = read("qml/Launcher")
const quick = read("qml/QuickSettings")

// Run the actual geometry bindings with logical-pixel window and screen sizes.
function binding(source, prefix) {
    const line = source.split("\n").find(s => s.trim().startsWith(prefix))
    assert.ok(line, prefix)
    const expr = line.trim().slice(prefix.length)
    return context => Function(...Object.keys(context), "return (" + expr + ")")(...Object.values(context))
}
const expressions = Object.fromEntries(["fullW","fullH","compactW","spaceAbove","spaceBelow","maxRows","flip","stacked","homeY"].map(name => {
    const type = ["flip","stacked"].includes(name) ? "bool" : name === "maxRows" ? "int" : "real"
    return [name,binding(launcher,"readonly property " + type + " " + name + ": ")]
}))
const widths = [320,360,375,390,412,480,600,720,768,797,798,800,960,1024,1280,1366,1920,2560,3440,5120]
const heights = [320,360,459,460,480,600,720,768,900,1080,1440,2160]
test("launcher fits narrow, short, large and ultrawide desktops", () => {
    for (const width of widths) for (const height of heights) {
        const p = {Theme,width,height,full:true}
        for (const name of ["fullW","fullH","stacked","homeY"]) p[name] = expressions[name](p)
        assert.ok(p.fullW <= Math.min(width - 16,1296))
        assert.ok(p.homeY >= 12 && p.homeY + p.fullH <= height - Theme.dockClearance(height))
        assert.ok(p.fullW - (p.stacked ? 0 : 430) - 20 >= 280)
        assert.ok(p.fullH - (p.stacked ? 116 : 78) >= 104)
    }
})
test("floating search fits whole rows on either side of a moved bar", () => {
    for (const height of heights) for(let barY=8; barY<=height-76; barY+=7) {
        const p = {Theme,height,barY,barH:64,full:false}
        for (const name of ["spaceAbove","spaceBelow","flip","maxRows"]) p[name] = expressions[name](p)
        const extent = 12 + 54 * p.maxRows
        assert.ok(p.maxRows >= 1 && p.maxRows <= 7)
        assert.ok(p.flip ? barY - extent >= 8 : barY + 64 + extent <= height - 8)
    }
})
test("quick settings keeps readable tile widths across breakpoints", () => {
    const count = binding(quick, "columns: ")
    const tile = binding(quick,"readonly property real tileW: ")
    for (let width=320; width<=1920; width++) {
        const body = {width:Theme.panelWidth(width,380)-32}
        const columns = count({body})
        const w = tile({body,columns,columnSpacing:6})
        assert.ok(w >= 98 && w <= 150)
        assert.ok(Math.abs(columns*w + (columns-1)*6 - body.width)<0.01)
    }
})
test("initial app sizes and minimum sizes leave room for desktop chrome", () => {
    for(const path of ["control/Main","control/StoreWindow","apps/music/Main","apps/clock/Main"]) {
        const src = read(path)
        const entries = ["width","height","minimumWidth","minimumHeight"].map(k => binding(src,k+": "))
        for(const width of widths) for(const height of heights) {
            const [w,h,mw,mh] = entries.map(f => f({Theme,Screen:{width,height}}))
            assert.ok(mw<=w && mh<=h && w<=width-24 && h<=height-96)
        }
    }
})
