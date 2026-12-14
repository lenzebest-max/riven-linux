#!/usr/bin/env python3
"""Tests for /usr/lib/riven/riven-wifi (plain-English Wi-Fi joining) and the Leviathan in riven-ascii.

NetworkManager is never touched: the D-Bus layer of riven-wifi's Joiner (adapters, profiles, one
activation) is replaced by scripted fakes, and the pure helpers are tested directly."""
import sys; sys.dont_write_bytecode = True
import contextlib, importlib.machinery, importlib.util, io, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def load(name, path):
    loader = importlib.machinery.SourceFileLoader(name, str(path))
    spec = importlib.util.spec_from_loader(name, loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


wifi = load("riven_wifi", ROOT / "desktop/rootfs/usr/lib/riven/riven-wifi")
ascii_ = load("riven_ascii", ROOT / "desktop/rootfs/usr/bin/riven-ascii")

PSK_ONLY = dict(flags=1, wpa=0, rsn=wifi.SEC_PSK)            # the owner's router: WPA2-Personal
USB = dict(dev="/d/usb", ap="/ap/1", strength=84, ifname="wlx58d8125ee1b8", kind="usb", hidden=False, **PSK_ONLY)
ONBOARD = dict(dev="/d/pci", ap="/ap/2", strength=11, ifname="wlp7s0", kind="pci", hidden=False, **PSK_ONLY)
PASSWORD = "lettersAnd1234"


class FakeErr(Exception):
    def __init__(self, name, msg=""):
        super().__init__(msg)
        self.name, self.msg = name, msg

    def get_dbus_name(self):
        return self.name

    def get_dbus_message(self):
        return self.msg


def handshake_failed(refusals, local=0, reason=7):
    """What Joiner.watch returns after NetworkManager re-asked for the password refusals+local times."""
    return {"ok": False, "reason": reason, "asks": refusals + local, "refusals": refusals, "local": local}


OK = {"ok": True, "reason": 0, "asks": 0, "refusals": 0, "local": 0}


class FakeJoiner(wifi.Joiner):
    """riven-wifi's Joiner with NetworkManager replaced by a script of results."""

    def __init__(self, cands, results, password=PASSWORD, saved=(), free=10 << 30, hidden_devs=(),
                 count=1, bound=""):
        super().__init__("HomeNet", password, connect=False)
        self.cands, self.results, self.saved, self.free = list(cands), list(results), list(saved), free
        self.hidden_devs = list(hidden_devs)
        self.count, self.bound = count, bound
        self.calls, self.deleted, self.bindings = [], [], []

    def adapter_count(self):
        return self.count

    def profile_binding(self, path):
        return self.bound

    def set_binding(self, path, ifname, to_disk):
        self.bindings.append((path, ifname, "disk" if to_disk else "memory"))
        return True

    def adapters(self):
        return [dict(c) for c in self.cands]

    def rescan(self):
        self.calls.append("rescan")

    def wifi_devices(self, ready_only=True):
        return [dict(c) for c in self.hidden_devs]

    def saved_profiles(self):
        return list(self.saved)

    def free_bytes(self):
        return self.free

    def start_agent(self):
        self.calls.append("agent")

    def join_new(self, cand, key_mgmt, pmf, permanent):
        self.calls.append(("new", cand["ifname"], key_mgmt, pmf, permanent, cand.get("hidden")))
        return self.results.pop(0)

    def join_saved(self, profile, cand):
        self.calls.append(("saved", cand["ifname"]))
        return self.results.pop(0)

    def delete(self, conn):
        self.deleted.append(conn)


def run(j):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = j.run()
    return code, out.getvalue().strip(), err.getvalue().strip()


class Security(unittest.TestCase):
    def test_wpa2_and_mixed_wpa3_use_psk(self):
        self.assertEqual(wifi.security(1, 0, wifi.SEC_PSK), ("wpa-psk", True))
        self.assertEqual(wifi.security(1, 0, wifi.SEC_PSK | wifi.SEC_SAE), ("wpa-psk", True))

    def test_wpa3_only_uses_sae(self):
        self.assertEqual(wifi.security(1, 0, wifi.SEC_SAE), ("sae", True))

    def test_open_owe_wep(self):
        self.assertEqual(wifi.security(0, 0, 0), ("", False))
        self.assertEqual(wifi.security(0, 0, wifi.SEC_OWE), ("owe", False))
        self.assertEqual(wifi.security(wifi.AP_PRIVACY, 0, 0), ("wep", True))

    def test_enterprise_is_refused_with_a_reason(self):
        mgmt, msg = wifi.security(1, 0, wifi.SEC_8021X)
        self.assertIsNone(mgmt)
        self.assertIn("user name", msg)


class Passwords(unittest.TestCase):
    def test_wpa_length(self):
        self.assertIn("8 to 63", wifi.check_password("wpa-psk", "short"))
        self.assertIsNone(wifi.check_password("wpa-psk", "longenough"))
        self.assertIsNone(wifi.check_password("wpa-psk", "0f" * 32))          # 64 hex digits: a raw key
        self.assertIn("8 to 63", wifi.check_password("wpa-psk", "x" * 64))

    def test_settings_carry_the_key_system_owned(self):
        self.assertEqual(wifi.wireless_security("wpa-psk", "pw123456"),
                         {"key-mgmt": "wpa-psk", "psk": "pw123456", "psk-flags": 0})
        self.assertEqual(wifi.wireless_security("sae", "pw123456", pmf=2)["pmf"], 2)
        self.assertEqual(wifi.wireless_security("wep", "abcde")["wep-key-type"], 1)
        self.assertEqual(wifi.wireless_security("wep", "my phrase")["wep-key-type"], 2)
        self.assertEqual(wifi.wireless_security("wep", "abcde")["wep-key-flags"], 0)


class Profile(unittest.TestCase):
    """What riven-wifi saves must come back by itself after a restart."""

    def test_system_profile_that_autoconnects(self):
        s = wifi.profile_settings("HomeNet", "wpa-psk", PASSWORD, 3, False, False, "u-1")
        con = s["connection"]
        self.assertEqual(con["uuid"], "u-1")
        self.assertEqual(con["type"], "802-11-wireless")
        self.assertIs(con["autoconnect"], True)
        self.assertEqual(con["permissions"], [])          # not tied to one account: a system profile
        self.assertEqual(s["802-11-wireless"]["ssid"], b"HomeNet")
        self.assertEqual(s["802-11-wireless"]["powersave"], 2)
        self.assertNotIn("hidden", s["802-11-wireless"])
        self.assertNotIn("assigned-mac-address", s["802-11-wireless"])
        sec = s[wifi.WSEC]
        self.assertEqual((sec["psk"], sec["psk-flags"], sec["pmf"]), (PASSWORD, 0, 3))

    def test_hidden_real_mac_and_open(self):
        s = wifi.profile_settings("HomeNet", "", "", 0, True, True, "u-2")
        self.assertIs(s["802-11-wireless"]["hidden"], True)
        self.assertEqual(s["802-11-wireless"]["assigned-mac-address"], "permanent")
        self.assertNotIn(wifi.WSEC, s)


class Binding(unittest.TestCase):
    """Two adapters: the saved profile is bound to the one that worked, so NetworkManager doesn't
    autoconnect it at boot on the 11 % card (and block it after the failed handshake)."""

    def test_new_profile_bound_only_when_asked(self):
        s = wifi.profile_settings("HomeNet", "wpa-psk", PASSWORD, 3, False, False, "u", ifname="wlx1")
        self.assertEqual(s["connection"]["interface-name"], "wlx1")
        self.assertNotIn("interface-name", wifi.profile_settings("HomeNet", "", "", 0, False, False, "u")["connection"])

    def test_rebind_keeps_everything_and_the_password(self):
        settings = {"connection": {"id": "HomeNet", "interface-name": "wlx1"}, wifi.WSEC: {"key-mgmt": "wpa-psk"}}
        out = wifi.rebind_settings(settings, {wifi.WSEC: {"psk": PASSWORD}}, "wlp7s0")
        self.assertEqual(out["connection"], {"id": "HomeNet", "interface-name": "wlp7s0"})
        self.assertEqual(out[wifi.WSEC], {"key-mgmt": "wpa-psk", "psk": PASSWORD})
        self.assertNotIn("interface-name", wifi.rebind_settings(settings, {}, "")["connection"])
        self.assertEqual(settings["connection"]["interface-name"], "wlx1")      # input untouched

    def test_saved_profile_moves_to_the_adapter_that_works(self):
        # Bound to the USB stick, which is unplugged: only the on-board card hears the router.
        j = FakeJoiner([ONBOARD], [OK], password="", saved=[("/p", "u-p")], count=2, bound="wlx58d8125ee1b8")
        self.assertEqual(run(j)[0], 0)
        self.assertEqual(j.bindings, [("/p", "wlp7s0", "memory"), ("/p", "wlp7s0", "disk")])

    def test_failed_move_puts_the_binding_back(self):
        j = FakeJoiner([ONBOARD], [handshake_failed(3)], password="", saved=[("/p", "u-p")], count=2,
                       bound="wlx58d8125ee1b8")
        self.assertEqual(run(j)[0], 1)
        self.assertEqual(j.bindings, [("/p", "wlp7s0", "memory"), ("/p", "wlx58d8125ee1b8", "memory")])

    def test_bound_adapter_goes_first(self):
        stronger_onboard = dict(ONBOARD, strength=90)
        j = FakeJoiner([stronger_onboard, USB], [OK], password="", saved=[("/p", "u-p")], count=2,
                       bound="wlx58d8125ee1b8")
        self.assertEqual(run(j)[0], 0)
        self.assertEqual([c for c in j.calls if c[0] == "saved"], [("saved", "wlx58d8125ee1b8")])
        self.assertEqual(j.bindings, [])

    def test_unbound_old_profile_gets_bound_after_success(self):
        j = FakeJoiner([USB, ONBOARD], [OK], password="", saved=[("/p", "u-p")], count=2)
        self.assertEqual(run(j)[0], 0)
        self.assertEqual(j.bindings, [("/p", "wlx58d8125ee1b8", "disk")])

    def test_single_adapter_left_clears_the_binding(self):
        j = FakeJoiner([ONBOARD], [OK], password="", saved=[("/p", "u-p")], count=1, bound="wlx58d8125ee1b8")
        self.assertEqual(run(j)[0], 0)
        self.assertEqual(j.bindings, [("/p", "wlp7s0", "memory"), ("/p", "", "disk")])

    def test_one_adapter_never_binds(self):
        j = FakeJoiner([USB], [OK], password="", saved=[("/p", "u-p")], count=1)
        self.assertEqual(run(j)[0], 0)
        self.assertEqual(j.bindings, [])


class Reasons(unittest.TestCase):
    def test_every_reason_has_words(self):
        self.assertIn("handshake", wifi.reason_text(7))
        self.assertNotIn("password", wifi.reason_text(7))   # reason 7 alone never proves a wrong password
        self.assertIn("address", wifi.reason_text(17))
        self.assertIn("reason 999", wifi.reason_text(999))

    def test_fail_never_prints_nothing(self):
        buf = io.StringIO()
        with contextlib.redirect_stderr(buf):
            self.assertEqual(wifi.fail(""), 1)
        self.assertTrue(buf.getvalue().strip())

    def test_full_disk_is_named(self):
        e = FakeErr("org.freedesktop.NetworkManager.Settings.Failed",
                    "failure adding connection: settings plugin does not support adding connections")
        self.assertEqual(wifi.dbus_error_text(e, free=0), wifi.DISK_FULL)
        self.assertEqual(wifi.dbus_error_text(e, free=100 << 20), wifi.DISK_FULL)
        self.assertEqual(wifi.dbus_error_text(e, free=20 << 30), wifi.SAVE_FAILED)
        self.assertEqual(wifi.dbus_error_text(e), wifi.SAVE_FAILED)
        self.assertEqual(wifi.dbus_error_text(FakeErr("x.Failed", "write: No space left on device")), wifi.DISK_FULL)
        self.assertIn("Settings > Storage", wifi.DISK_FULL)

    def test_permission_error(self):
        self.assertIn("administrator", wifi.dbus_error_text(FakeErr("org.freedesktop.NetworkManager.Settings.PermissionDenied")))


class Adapters(unittest.TestCase):
    def test_kind_from_name_when_sysfs_is_missing(self):
        none = "/nonexistent-sysfs"
        self.assertEqual(wifi.adapter_kind("wlx58d8125ee1b8", none), "usb")
        self.assertEqual(wifi.adapter_kind("wlp0s20f0u1", none), "usb")
        self.assertEqual(wifi.adapter_kind("wlp7s0", none), "pci")
        self.assertEqual(wifi.adapter_kind("wlan0", none), "")

    def test_labels(self):
        self.assertEqual(wifi.adapter_label("wlp7s0", "pci"), "the on-board Wi-Fi card (wlp7s0)")
        self.assertEqual(wifi.adapter_label("wlp7s0", "pci", 11), "the on-board Wi-Fi card (wlp7s0, 11 %)")
        self.assertEqual(wifi.adapter_label("", ""), "the Wi-Fi adapter")


class Agent(unittest.TestCase):
    def conn(self, uid, psk=None, km="wpa-psk"):
        sec = {"key-mgmt": km}
        if psk is not None:
            sec["psk"] = psk
        return {"connection": {"uuid": uid, "id": "HomeNet"}, wifi.WSEC: sec}

    def test_answers_only_its_own_profile(self):
        p = wifi.SecretPolicy()
        p.arm("mine", PASSWORD)
        self.assertIsNone(p.answer(self.conn("other"), "/c/2", wifi.WSEC, wifi.GS_REQUEST_NEW))
        self.assertIsNone(p.answer(self.conn("mine"), "/c/1", "802-1x", wifi.GS_REQUEST_NEW))
        self.assertEqual(p.answer(self.conn("mine"), "/c/1", wifi.WSEC, 1 | wifi.GS_REQUEST_NEW),
                         {wifi.WSEC: {"psk": PASSWORD}})
        p.disarm()
        self.assertIsNone(p.answer(self.conn("mine"), "/c/1", wifi.WSEC, wifi.GS_REQUEST_NEW))

    def test_bounded_and_counted(self):
        asked = []
        p = wifi.SecretPolicy()
        p.arm("mine", PASSWORD, lambda: asked.append(1))
        answers = [p.answer(self.conn("mine"), "/c/1", wifi.WSEC, 1 | wifi.GS_REQUEST_NEW) for _ in range(4)]
        self.assertEqual(sum(a is not None for a in answers), wifi.MAX_REASKS)
        self.assertEqual((p.asks, len(asked)), (4, 4))

    def test_saved_profile_gets_its_own_key_back_and_wep(self):
        p = wifi.SecretPolicy()
        p.arm("saved", "")
        self.assertEqual(p.answer(self.conn("saved", psk="oldsecret"), "/c/1", wifi.WSEC, 3), {wifi.WSEC: {"psk": "oldsecret"}})
        self.assertIsNone(p.answer(self.conn("saved"), "/c/1", wifi.WSEC, 3))   # nothing to give
        p.arm("wep", "abcde")
        self.assertEqual(p.answer(self.conn("wep", km="none"), "/c/3", wifi.WSEC, 3), {wifi.WSEC: {"wep-key0": "abcde"}})


class Joining(unittest.TestCase):
    def test_owner_case_joins_on_the_usb_adapter_first(self):
        j = FakeJoiner([USB, ONBOARD], [OK], saved=[("/old", "u-old")])
        code, out, err = run(j)
        self.assertEqual((code, out, err), (0, "Connected", ""))
        self.assertEqual(j.calls[1], ("new", "wlx58d8125ee1b8", "wpa-psk", 3, False, False))
        self.assertEqual(j.deleted, ["/old"])                 # old profile dropped only after success
        self.assertIn("agent", j.calls)

    def test_weak_card_alone_is_not_called_a_wrong_password(self):
        j = FakeJoiner([ONBOARD], [handshake_failed(3), handshake_failed(3)])
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertNotIn("password", err.lower().split("check")[0])
        self.assertIn("handshake", err)
        self.assertIn("11 %", err)
        self.assertIn("antennas", err)
        self.assertIn("on-board Wi-Fi card (wlp7s0)", err)

    def test_weak_card_handshake_failure_moves_to_the_other_adapter(self):
        # Strongest first; if only the weak card were first, it must hand over after one attempt.
        j = FakeJoiner([ONBOARD, USB], [handshake_failed(3), OK])
        code, out, _err = run(j)
        self.assertEqual((code, out), (0, "Connected"))
        tried = [c[1] for c in j.calls if c[0] == "new"]
        self.assertEqual(tried, ["wlp7s0", "wlx58d8125ee1b8"])

    def test_dropped_handshakes_on_good_signal_try_the_other_adapter(self):
        # The USB adapter lost the handshake on its own side (wpa_supplicant: locally generated).
        j = FakeJoiner([USB, ONBOARD], [handshake_failed(0, local=3), handshake_failed(0, local=3), OK])
        code, out, _err = run(j)
        self.assertEqual((code, out), (0, "Connected"))
        self.assertEqual([c[1] for c in j.calls if c[0] == "new"], ["wlx58d8125ee1b8"] * 2 + ["wlp7s0"])

    def test_repeated_refusal_on_good_signal_is_a_wrong_password(self):
        j = FakeJoiner([USB, ONBOARD], [handshake_failed(3)])
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertTrue(err.startswith("Wrong password"), err)
        self.assertIn("84 %", err)
        self.assertNotIn(PASSWORD, err)
        self.assertEqual([c[1] for c in j.calls if c[0] == "new"], ["wlx58d8125ee1b8"])   # weak card not tried
        self.assertEqual(j.deleted, [])

    def test_one_refusal_is_not_enough(self):
        timeout = {"ok": False, "reason": 11, "asks": 0}
        j = FakeJoiner([USB], [handshake_failed(1, reason=11), timeout, timeout])   # + real-MAC retry, PMF mode
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertNotIn("Wrong password", err)
        self.assertIn("handshake", err)
        self.assertIn("84 %", err)

    def test_wpa3_mode_is_tried_before_calling_it_wrong(self):
        mixed = dict(USB, rsn=wifi.SEC_PSK | wifi.SEC_SAE)
        j = FakeJoiner([mixed], [handshake_failed(3), OK])
        code, out, _err = run(j)
        self.assertEqual((code, out), (0, "Connected"))
        self.assertEqual([c[2] for c in j.calls if c[0] == "new"], ["wpa-psk", "sae"])

    def test_both_adapters_failing_names_both(self):
        j = FakeJoiner([USB, ONBOARD], [{"ok": False, "reason": 5, "asks": 0}] * 2 + [handshake_failed(2)] * 2)
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertIn("address", err)                          # the USB adapter's own failure first
        self.assertIn("also tried the on-board Wi-Fi card (wlp7s0, 11 %)", err)

    def test_real_mac_retry_kept(self):
        j = FakeJoiner([USB], [{"ok": False, "reason": 10, "asks": 0}, OK])
        self.assertEqual(run(j)[0], 0)
        self.assertEqual([c[4] for c in j.calls if c[0] == "new"], [False, True])

    def test_full_disk_stops_before_adding_a_profile(self):
        j = FakeJoiner([USB], [], free=0)
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertIn("disk is full", err)
        self.assertFalse([c for c in j.calls if c[0] == "new"])

    def test_add_refused_on_a_nearly_full_disk(self):
        e = FakeErr("org.freedesktop.NetworkManager.Settings.Failed",
                    "failure adding connection: settings plugin does not support adding connections")
        j = FakeJoiner([USB], [{"error": e}], free=200 << 20)
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertIn("disk is full", err)

    def test_saved_profile_used_without_password(self):
        j = FakeJoiner([USB, ONBOARD], [handshake_failed(0, local=2), OK], password="", saved=[("/p", "u-p")])
        code, out, _err = run(j)
        self.assertEqual((code, out), (0, "Connected"))
        self.assertEqual([c for c in j.calls if c[0] == "saved"], [("saved", "wlx58d8125ee1b8"), ("saved", "wlp7s0")])
        self.assertEqual(j.deleted, [])

    def test_saved_password_refused(self):
        j = FakeJoiner([USB], [handshake_failed(3)], password="", saved=[("/p", "u-p")])
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertIn("saved password no longer works", err)

    def test_saved_profile_on_weak_card_is_honest(self):
        j = FakeJoiner([ONBOARD], [handshake_failed(3)], password="", saved=[("/p", "u-p")])
        code, _out, err = run(j)
        self.assertNotIn("password", err.lower())
        self.assertIn("11 %", err)

    def test_hidden_network_by_name(self):
        dev = dict(dev="/d/usb", ap="/", strength=None, ifname="wlx1", kind="usb", hidden=True, flags=0, wpa=0, rsn=0)
        j = FakeJoiner([], [OK], hidden_devs=[dev])
        self.assertEqual(run(j)[0], 0)
        self.assertEqual(j.calls[0], "rescan")
        self.assertTrue([c for c in j.calls if c[0] == "new" and c[5] is True])

    def test_out_of_time(self):
        j = FakeJoiner([USB], [])
        j.remaining = lambda: 0
        code, _out, err = run(j)
        self.assertEqual(code, 1)
        self.assertIn("ran out of time", err)


class JoinNew(unittest.TestCase):
    """join_new against a fake NetworkManager: the profile of a failed attempt is removed, and the
    secret agent is armed for exactly the profile that was added."""

    class Dbus:
        DBusException = FakeErr
        ByteArray, UInt32, String, Boolean = bytes, int, str, bool

        @staticmethod
        def Dictionary(d, signature=None):
            return dict(d)

        @staticmethod
        def Array(a, signature=None):
            return list(a)

    def make(self, result):
        j = wifi.Joiner("HomeNet", PASSWORD, connect=False)
        j.dbus = self.Dbus
        added, deleted = [], []

        class NM:
            @staticmethod
            def AddAndActivateConnection(settings, dev, ap):
                added.append((settings, dev, ap))
                return "/c/7", "/a/7"

        j.nm = NM
        j.delete = deleted.append

        def watch(cand, start, uid):
            start()
            self.assertEqual(added[-1][0]["connection"]["uuid"], uid)
            return dict(result)

        j.watch = watch
        return j, added, deleted

    def test_failed_attempt_profile_removed(self):
        j, added, deleted = self.make(handshake_failed(1))
        res = j.join_new(USB, "wpa-psk", 3, False)
        self.assertFalse(res["ok"])
        self.assertEqual(deleted, ["/c/7"])
        self.assertEqual(added[0][1:], ("/d/usb", "/ap/1"))

    def test_success_keeps_profile(self):
        j, added, deleted = self.make(OK)
        self.assertTrue(j.join_new(USB, "wpa-psk", 3, False)["ok"])
        self.assertEqual(deleted, [])
        self.assertNotIn("interface-name", added[0][0]["connection"])     # one adapter: no binding

    def test_two_adapters_bind_the_new_profile(self):
        j, added, _deleted = self.make(OK)
        j.multi = True
        j.join_new(USB, "wpa-psk", 3, False)
        self.assertEqual(added[0][0]["connection"]["interface-name"], "wlx58d8125ee1b8")


class Watch(unittest.TestCase):
    """Joiner.watch and the secret agent with fake dbus-python/GLib modules: NetworkManager re-asks for
    the password after each failed handshake, then gives up with reason 7 (NO_SECRETS)."""

    def make(self, disconnect_reason):
        import types
        j = wifi.Joiner("HomeNet", PASSWORD, connect=False)
        j.dbus = JoinNew.Dbus
        rx, deactivated = {}, []

        class Loop:
            def run(self):
                conn = {"connection": {"uuid": "u-9"}, wifi.WSEC: {"key-mgmt": "wpa-psk"}}
                self.answers = [j.policy.answer(conn, "/c/9", wifi.WSEC, 1 | wifi.GS_REQUEST_NEW) for _ in range(3)]
                Loop.last = self
                rx[(wifi.NM + ".Device", "/d/usb")](wifi.ST_FAILED, wifi.ST_NEED_AUTH, 7)

            def quit(self):
                pass

        j.GLib = types.SimpleNamespace(MainLoop=Loop, timeout_add=lambda ms, fn: 1)

        def add_rx(fn, signal, iface, service, path):
            rx[(iface, path)] = fn
            return types.SimpleNamespace(remove=lambda: None)

        j.bus = types.SimpleNamespace(add_signal_receiver=add_rx)
        j.prop = lambda path, name, key: 1
        j.nm = types.SimpleNamespace(DeactivateConnection=deactivated.append)
        j.supplicant_disconnect_reason = lambda ifname: disconnect_reason
        return j, Loop, deactivated

    def test_router_refusals_are_counted(self):
        j, Loop, deactivated = self.make(15)                 # the router sent "4-way handshake timeout"
        st = j.watch(USB, lambda: "/a/9", "u-9")
        self.assertEqual((st["ok"], st["reason"], st["asks"], st["refusals"], st["local"]), (False, 7, 3, 3, 0))
        self.assertEqual(sum(a is not None for a in Loop.last.answers), wifi.MAX_REASKS)
        self.assertEqual(deactivated, ["/a/9"])
        self.assertIsNone(j.policy.uid)                       # disarmed: answers nothing after the attempt

    def test_local_drops_are_not_refusals(self):
        j, _Loop, _d = self.make(-15)                         # this PC gave up on the handshake itself
        st = j.watch(USB, lambda: "/a/9", "u-9")
        self.assertEqual((st["refusals"], st["local"]), (0, 3))

    def test_agent_registers_answers_and_unregisters(self):
        import types
        calls = []

        class Exc(Exception):
            pass

        def method(*a, **k):
            return lambda f: f

        service = types.ModuleType("dbus.service")
        service.Object = type("Object", (), {"__init__": lambda self, bus, path: calls.append(("export", path)),
                                             "remove_from_connection": lambda self: calls.append("unexport")})
        service.method = method
        fake_dbus = types.ModuleType("dbus")
        fake_dbus.service, fake_dbus.DBusException = service, Exc
        saved = {k: sys.modules.get(k) for k in ("dbus", "dbus.service")}
        sys.modules.update({"dbus": fake_dbus, "dbus.service": service})
        try:
            j = wifi.Joiner("HomeNet", PASSWORD, connect=False)
            j.bus, j.dbus = object(), fake_dbus
            mgr = types.SimpleNamespace(Register=lambda ident: calls.append(("register", ident)),
                                        Unregister=lambda: calls.append("unregister"))
            j.iface = lambda path, name, service=None: mgr
            j.start_agent()
            self.assertEqual(calls[0], ("export", wifi.AGENT_PATH))
            self.assertTrue(calls[1][1].startswith("riven.wifi.join."))
            j.policy.arm("u-1", PASSWORD)
            conn = {"connection": {"uuid": "u-1"}, wifi.WSEC: {"key-mgmt": "wpa-psk"}}
            self.assertEqual(j.agent.GetSecrets(conn, "/c/1", wifi.WSEC, [], 3), {wifi.WSEC: {"psk": PASSWORD}})
            other = {"connection": {"uuid": "someone-else"}}
            with self.assertRaises(Exc) as cm:
                j.agent.GetSecrets(other, "/c/2", wifi.WSEC, [], 3)
            self.assertNotIn(PASSWORD, str(cm.exception))
            j.close()
            self.assertEqual(calls[-2:], ["unregister", "unexport"])
            self.assertIsNone(j.agent)
        finally:
            for k, v in saved.items():
                if v is None:
                    sys.modules.pop(k, None)
                else:
                    sys.modules[k] = v


class Forget(unittest.TestCase):
    def test_forget_by_name(self):
        j = wifi.Joiner("HomeNet", "", connect=False)
        j.dbus = JoinNew.Dbus
        gone = []

        class Conn:
            def __init__(self, path):
                self.path = path

            def Delete(self):
                gone.append(self.path)

        j.iface = lambda path, name, service=None: Conn(path)
        j.wifi_profiles = lambda: [("/c/1", "HomeNet", b"HomeNet", "a"), ("/c/2", "HomeNet 1", b"HomeNet", "b"),
                                   ("/c/3", "Other", b"Other", "c")]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertEqual(j.forget(), 0)
        self.assertEqual(gone, ["/c/1", "/c/2"])
        j.wifi_profiles = lambda: []
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            self.assertEqual(j.forget(), 1)
        self.assertIn("no saved network", err.getvalue())

    def test_usage(self):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            self.assertEqual(wifi.main(["bogus"]), 2)
        self.assertIn("forget", out.getvalue())


class Leviathan(unittest.TestCase):
    def test_logo_loads_with_colours(self):
        ascii_.LOGO_FILE = str(ROOT / "desktop/rootfs/usr/share/riven/terminal/riven-logo.txt")
        logo = ascii_.load_logo()
        self.assertGreaterEqual(len(logo), 18)
        self.assertTrue(all(g in ascii_.LOGO_RGB for row in logo for _x, _c, g in row))

    def test_frames_render_at_any_size(self):
        ascii_.LOGO_FILE = str(ROOT / "desktop/rootfs/usr/share/riven/terminal/riven-logo.txt")
        codes = {k: "" for k in ascii_.RGB}
        codes["_rgb"] = True
        for cols, rows in ((20, 6), (60, 24), (120, 40)):
            state = {}
            for t in range(40):
                out = ascii_.frame("leviathan", t, state, codes, cols, rows, hint=True)
            self.assertIn("\x1b[", out)


if __name__ == "__main__":
    unittest.main()
