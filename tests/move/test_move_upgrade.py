"""Public beta migration tests using only temporary fixtures and stub installers."""
import json
import os
import subprocess
import unittest
from unittest.mock import patch

from test_riven_move import TempHome, rm


class Upgrade(TempHome):
    def setUp(self):
        super().setUp()
        self.source = self.td / "windows"
        self.source.mkdir()

    def migrate(self, items):
        return rm.apply(self.source, "windows", items, link_info={"linkable": False})

    def test_store_is_loaded_from_the_repo(self):
        apps = rm.load_apps()
        self.assertGreater(len(apps), 230)
        found = {a["name"]: a for a in rm.match_apps(["Shotcut 24.1 (x64)", "Joplin", "Microsoft 365"])}
        self.assertIn("LibreOffice", found)
        self.assertEqual(found["Shotcut"]["how"], "flatpak")
        self.assertFalse(found["Joplin"]["default"])
        self.assertEqual(rm.match_apps(["Joplin Plus Plus"]), [])

    def test_checklist_and_apps_only(self):
        for name in ["Shotcut", "Remove Test", "Mystery App", "Joplin"]:
            self.mk("windows/AppData/Roaming/Microsoft/Windows/Start Menu/Programs/" + name + ".lnk")
        _, items, apps = rm.inspect(self.source, "windows", emit_events=False)
        self.assertFalse(items)
        self.assertEqual([a["name"] for a in apps if a["how"] == "manual"], ["Mystery App"])
        self.assertEqual(len([a for a in apps if a["how"] == "flatpak"]), 2)

    def test_installed_apps_are_unticked(self):
        apps = rm.match_apps(["Spotify", "VLC"])
        with patch.object(rm.shutil, "which", return_value="/stub"), patch.object(
                rm.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, "vlc installed\ncom.spotify.Client\n")):
            rm.mark_installed(apps)
        self.assertEqual(len(apps), 2)
        self.assertTrue(all(a["installed"] and not a["default"] for a in apps))

    def test_no_unrecognized_app_or_flathub_install(self):
        with patch.object(rm.subprocess, "run") as run:
            report = rm.install_apps(["store.made.up", "spotify"], False)
        run.assert_not_called()
        self.assertEqual(len(report), 2)
        self.assertFalse(any(r["ok"] for r in report))

    def test_approved_installer_only_once(self):
        item = rm.match_apps(["Shotcut"])[0]
        with patch.object(rm.shutil, "which", return_value="/stub"), patch.object(
                rm.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, "", "")) as run:
            report = rm.install_apps([item["id"], item["id"]], True)
            self.assertEqual(sum(item["target"] in call.args[0] for call in run.call_args_list), 1)
        self.assertTrue(report[0]["ok"])

    def test_extra_folders_and_empty_directories(self):
        folders = ["Saved Games", "Contacts", "Favorites", "3D Objects", "Projects", "Dropbox", "Google Drive"]
        for d in folders:
            self.mk("windows/" + d + "/a.txt", "example")
        (self.source / "Projects/empty").mkdir()
        _, items, _ = rm.inspect(self.source, "windows", emit_events=False)
        self.assertEqual(len(items), len(folders))
        report = self.migrate({i["id"]: i["paths"] for i in items})
        self.assertTrue(all(r["ok"] and r["copied"] == 1 for r in report))
        for d in folders:
            self.assertEqual((self.home / d / "a.txt").read_text(), "example")
        self.assertTrue((self.home / "Projects/empty").is_dir())

    def test_retry_distinguishes_same_time_and_size(self):
        data = bytes(9 * 1024 * 1024)
        original = self.mk("riven/Documents/file.bin", data + b"A")
        source = self.mk("windows/Documents/file.bin", data + b"B")
        os.utime(original, (1234567890, 1234567890))
        os.utime(source, (1234567890, 1234567890))
        first = self.migrate({"files.documents": ["Documents"]})[0]
        again = self.migrate({"files.documents": ["Documents"]})[0]
        self.assertEqual((first["renamed"], again["skipped"]), (1, 1))
        self.assertEqual(len(list(original.parent.iterdir())), 2)
        self.assertEqual(original.read_bytes()[-1:], b"A")
        self.assertTrue(rm.same_file(source, original.with_name("file (from Windows).bin")))

    def test_copy_failure_leaves_no_partial_destination(self):
        self.mk("windows/Pictures/test.png", "photo")
        with patch.object(rm.os, "link", side_effect=OSError("write failed")):
            r = self.migrate({"files.pictures": ["Pictures"]})[0]
        self.assertFalse(r["ok"])
        self.assertEqual(list((self.home / "Pictures").iterdir()), [])
        self.assertTrue((self.source / "Pictures/test.png").exists())

    def test_detect_verification_failure(self):
        self.mk("windows/Projects/test.txt", "one")
        with patch.object(rm.hashlib, "file_digest") as digest:
            digest.return_value.digest.return_value = b"wrong"
            r = self.migrate({"files.projects": ["Projects"]})[0]
        self.assertFalse(r["ok"])
        self.assertFalse((self.home / "Projects/test.txt").exists())

    def test_symlink_does_not_replace_existing_file(self):
        target = self.mk("other/outside.txt", "untouched")
        self.mk("windows/Downloads/text.txt", "hello")
        dst = self.home / "Downloads"
        dst.mkdir()
        (dst / "text.txt").symlink_to(target)
        self.assertTrue(self.migrate({"files.downloads": ["Downloads"]})[0]["ok"])
        self.assertEqual(target.read_text(), "untouched")
        self.assertEqual((dst / "text (from Windows).txt").read_text(), "hello")

    def test_skips_private_files(self):
        self.mk("windows/Documents/personal.txt")
        self.mk("windows/Documents/.env")
        self.mk("windows/Documents/passwords.csv")
        r = self.migrate({"files.documents": ["Documents"]})[0]
        self.assertEqual(r["copied"], 1)
        self.assertEqual([f.name for f in (self.home / "Documents").iterdir()], ["personal.txt"])

    def test_partial_review(self):
        item = {"id": "files.documents", "partial": True, "group": "files", "bytes": 100}
        plan = rm.plan_defaults([item])
        self.assertFalse(item["default"])
        self.assertEqual(plan["need"], 0)

    def test_two_work_accounts_and_loose_files(self):
        for account in ["Team", "School"]:
            self.mk("windows/OneDrive - " + account + "/shared.txt", account)
        self.mk("windows/budget.xlsx")
        self.mk("windows/NTUSER.DAT")
        _, items, _ = rm.inspect(self.source, "windows", emit_events=False)
        self.assertEqual({i["id"] for i in items}, {"files.workcloud", "files.loose"})
        report = self.migrate({i["id"]: i["paths"] for i in items})
        self.assertTrue(all(r["ok"] for r in report))
        self.assertEqual((self.home / "OneDrive accounts/OneDrive - Team/shared.txt").read_text(), "Team")
        self.assertEqual((self.home / "OneDrive accounts/OneDrive - School/shared.txt").read_text(), "School")
        self.assertEqual([x.name for x in (self.home / "From Windows").iterdir()], ["budget.xlsx"])

    def test_room_after_partial_move(self):
        self.mk("windows/Documents/already.txt", bytes(1000000))
        self.mk("riven/Documents/already.txt", bytes(1000000))
        self.mk("windows/Documents/todo.txt", "short")
        _, items, _ = rm.inspect(self.source, "windows", emit_events=False,
                                 space=(rm.reserve_for(40 * rm.GiB) + 10000, 40 * rm.GiB))
        self.assertEqual(items[0]["duplicate_files"], 1)
        self.assertTrue(items[0]["default"])
        self.assertEqual(items[0]["need"], rm.need_bytes(5, 1))
