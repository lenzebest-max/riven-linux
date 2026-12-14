#!/usr/bin/env python3
"""Tests for the RIVEN Add-on Center: the catalog is sound and every apply type does what it says."""
import sys; sys.dont_write_bytecode = True
import importlib.machinery, importlib.util, json, os, shutil, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARE = ROOT / "desktop/rootfs/usr/share/riven/addons"
TYPES = {"kwinEffect", "kconfig", "kconfigMulti", "xkbOption", "shell", "shellList", "shellListOff", "konsoleScheme",
         "konsoleProfile", "firefox", "firefoxCss", "bang", "snippet", "launcher"}


def load():
    os.environ["RIVEN_ADDONS_SHARE"] = str(SHARE)
    os.environ["RIVEN_ADDONS_DRY"] = "1"
    loader = importlib.machinery.SourceFileLoader("riven_addons", str(ROOT / "desktop/rootfs/usr/lib/riven/riven-addons"))
    spec = importlib.util.spec_from_loader("riven_addons", loader)
    m = importlib.util.module_from_spec(spec)
    loader.exec_module(m)
    m.emit = lambda o: None
    return m


class Catalog(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cat = json.loads((SHARE / "catalog.json").read_text())

    def test_size_and_types(self):
        items = self.cat["items"]
        self.assertGreaterEqual(len(items), 1000)
        self.assertEqual(len({i["id"] for i in items}), len(items))
        for i in items:
            self.assertIn(i["type"], TYPES, i["id"])
            self.assertTrue(i["name"] and i["category"], i["id"])

    def test_exclusive_groups_have_one_default(self):
        groups = {}
        for i in self.cat["items"]:
            if i.get("exclusive"):
                groups.setdefault(i["group"], []).append(i)
        for g, members in groups.items():
            defaults = [m for m in members if m.get("default")]
            self.assertLessEqual(len(defaults), 1, g)
            if g not in ("ambient", "wallpaper"):        # no ambient scene and RIVEN Flow are the defaults there
                self.assertEqual(len(defaults), 1, g)

    def test_bangs_and_snippets_files(self):
        bangs = json.loads((SHARE / "bangs.json").read_text())
        self.assertGreater(len(bangs), 5000)
        self.assertTrue(all(b["u"].startswith("https://") and "{{{s}}}" in b["u"] for b in bangs[:500]))
        by = {b["t"]: b for b in bangs}
        for i in self.cat["items"]:
            if i["type"] == "bang":
                self.assertIn(i["params"]["trigger"], by)
        snips = {s["k"] for s in json.loads((SHARE / "snippets.json").read_text())}
        for i in self.cat["items"]:
            if i["type"] == "snippet":
                self.assertIn(i["params"]["key"], snips)

    def test_generated_files_exist(self):
        share = ROOT / "desktop/rootfs/usr/share"
        for i in self.cat["items"]:
            if i["type"] == "konsoleScheme" and i["params"]["scheme"] != "Riven":
                self.assertTrue((share / "konsole" / (i["params"]["scheme"] + ".colorscheme")).exists(), i["id"])
            if i["type"] == "shell" and str(i["params"].get("on", "")).startswith("image:/usr/share/riven/wallpapers/gen/"):
                self.assertTrue((share / i["params"]["on"][len("image:/usr/share/"):]).exists(), i["id"])


class Apply(unittest.TestCase):
    def setUp(self):
        self.td = Path(tempfile.mkdtemp())
        os.environ["HOME"] = str(self.td)
        os.environ["XDG_CONFIG_HOME"] = str(self.td / ".config")
        self.m = load()
        self.cat = self.m.load_catalog()
        self.m.CALLS.clear()

    def tearDown(self):
        shutil.rmtree(self.td, ignore_errors=True)

    def shell(self):
        return json.loads((self.td / ".config/riven/shell.json").read_text())

    def test_exclusive_accent(self):
        self.m.set_item(self.cat, "accent-emerald", True)
        self.assertEqual(self.shell()["accent"], "#22B35E")
        st = self.m.load_state()
        self.assertTrue(st["accent-emerald"]) ; self.assertFalse(st["accent-royal-violet"])
        self.m.set_item(self.cat, "accent-emerald", False)          # off = back to the default
        self.assertEqual(self.shell()["accent"], "#713BDE")

    def test_widget_list(self):
        self.m.set_item(self.cat, "widget-calendar", True)
        self.assertIn("calendar", self.shell()["widgets"])
        self.assertIn("clock", self.shell()["widgets"])
        self.m.set_item(self.cat, "widget-clock", False)
        self.assertNotIn("clock", self.shell()["widgets"])

    def test_muted_sound(self):
        self.m.set_item(self.cat, "mute-screenshot", False)
        self.assertEqual(self.shell()["mutedSounds"], ["screenshot"])

    def test_kwin_effect_commands(self):
        self.m.set_item(self.cat, "kwin-wobblywindows", True)
        flat = [" ".join(c) for c in self.m.CALLS]
        self.assertTrue(any("kwriteconfig6 --file kwinrc --group Plugins --key wobblywindowsEnabled true" in c for c in flat))
        self.assertTrue(any("loadEffect s wobblywindows" in c for c in flat))

    def test_hot_corner_exclusive(self):
        self.m.set_item(self.cat, "kwin-opt-corner-bottomright-lockscreen", True)
        st = self.m.load_state()
        self.assertTrue(st["kwin-opt-corner-bottomright-lockscreen"])
        self.assertFalse(st["kwin-opt-corner-bottomright-none"])

    def test_konsole_scheme_and_profile(self):
        self.m.set_item(self.cat, "term-nebula", True)
        self.m.set_item(self.cat, "konsole-font-14", True)
        text = (self.td / ".local/share/konsole/Riven.profile").read_text()
        self.assertIn("ColorScheme=RIVEN-Nebula", text)
        self.assertIn("Font=JetBrains Mono,14", text)

    def test_firefox_block(self):
        prof = self.td / ".mozilla/firefox/abc.default"
        prof.mkdir(parents=True); (prof / "prefs.js").write_text("")
        (prof / "user.js").write_text('user_pref("mine", 1);\n')
        self.m.set_item(self.cat, "ff-vertical-tabs", True)
        self.m.set_item(self.cat, "ff-vertical-tabs", True)          # twice: still one block
        uj = (prof / "user.js").read_text()
        self.assertEqual(uj.count("RIVEN add-ons begin"), 1)
        self.assertIn('user_pref("sidebar.verticalTabs", true);', uj)
        self.assertIn('user_pref("mine", 1);', uj)

    def test_firefox_css_block(self):
        prof = self.td / ".librewolf/abc.default"
        prof.mkdir(parents=True); (prof / "prefs.js").write_text("")
        (prof / "chrome").mkdir(); (prof / "chrome/userChrome.css").write_text("/* mine */\n#nav-bar { color: red; }\n")
        self.m.set_item(self.cat, "ffcss-rounded-tabs", True)
        self.m.set_item(self.cat, "ffcss-close-on-hover", True)
        css = (prof / "chrome/userChrome.css").read_text()
        self.assertEqual(css.count("RIVEN add-ons begin"), 1)
        self.assertIn("border-radius: 10px", css)
        self.assertIn(".tab-close-button", css)
        self.assertIn("#nav-bar { color: red; }", css)                    # the user's own CSS stays
        self.assertIn('user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);', (prof / "user.js").read_text())
        self.m.set_item(self.cat, "ffcss-pill-tabs", True)                # same group: replaces rounded
        css = (prof / "chrome/userChrome.css").read_text()
        self.assertIn("border-radius: 999px", css)
        self.assertNotIn("border-radius: 10px", css)
        self.m.set_item(self.cat, "ffcss-standard-tabs", True)            # Firefox's own shape: no tab CSS left
        self.m.set_item(self.cat, "ffcss-close-on-hover", False)
        css = (prof / "chrome/userChrome.css").read_text()
        self.assertNotIn("border-radius", css)
        self.assertIn("#nav-bar { color: red; }", css)

    def test_taskbar_style(self):
        self.m.set_item(self.cat, "taskbar-liquid", True)
        self.assertEqual(self.shell()["dockStyle"], "liquid")
        self.m.set_item(self.cat, "taskbar-radius-27", True)
        self.assertEqual(self.shell()["dockRadius"], 27)

    def test_xkb_option(self):
        self.m.set_item(self.cat, "xkb-caps-escape", True)
        self.assertTrue(any("caps:escape" in " ".join(c) for c in self.m.CALLS))

    def test_missing_requirement(self):
        it = {"id": "x", "name": "X", "requires": "/nonexistent/path"}
        self.assertFalse(self.m.available(it))


if __name__ == "__main__":
    unittest.main(verbosity=1)
