"""Run against temporary saves only, including from the embedded Windows Python."""
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

# Embedded Python has ../editor in its isolated search path.
if not sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"editor"))
import season
import installation
from artwork import _logo_file
from agents import free_agent


class EditorTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name).resolve() / "Test Å"
        self.slot = self.base/"Season Saves"/"Save Slot 02"
        self.slot.mkdir(parents=True)
        self.file = self.slot/"PRO_LEAGUE_SAVE_FILE"
        player = free_agent(2027, 3, season.ATTRS)
        player.update(fn="Sample",ln="Player")
        self.before = json.dumps(dict(leagueName="Example",shortName="EX",leagueType=0,
            season=dict(currentYear=2027),meta=dict(uPID=4),teams=[],freeAgents=[player]),
            indent=2).encode()
        self.file.write_bytes(self.before)
        self.store = season.Store(self.slot, self.base/"private")
        self.store.load(self.slot.name,self.file.name)
        self.edit = [dict(path=["players",0,"attributes","DNK",0],value=13)]

    def test_backup_save_restore(self):
        with patch("season.game_running",return_value=False):
            info = self.store.save(self.edit)
            self.assertEqual(Path(info["backup"]).read_bytes(),self.before)
            changed = self.file.read_bytes()
            self.assertEqual(json.loads(changed)["freeAgents"][0]["attributes"]["DNK"],[13,15])
            row, = self.store.history()
            restored = self.store.restore(**{k:row[k] for k in ("slot","league","name","stamp")})
            self.assertEqual(Path(restored["backup"]).read_bytes(),changed)
            self.assertEqual(self.file.read_bytes(),self.before)

    def test_external_changes_and_running_game_block_writes(self):
        with patch("season.game_running",return_value=True), self.assertRaisesRegex(ValueError,"Close Hoop Land"):
            self.store.save(self.edit)
        self.file.write_bytes(self.before+b" ")
        with self.assertRaisesRegex(ValueError,"changed"):
            self.store.save(self.edit)
        self.assertEqual(self.file.read_bytes(),self.before+b" ")
        self.assertFalse(self.store.history())

    def test_failed_replace_keeps_original(self):
        with patch("season.game_running",return_value=False), patch("os.replace",side_effect=PermissionError):
            with self.assertRaises(PermissionError):
                self.store.save(self.edit)
        self.assertEqual(self.file.read_bytes(),self.before)
        self.assertFalse(list(self.slot.glob(".hoop-*")))
        self.assertEqual(len(self.store.history()),1)

    def test_steam_library(self):
        root = self.base/"Steam"
        library = self.base/"Other Library"
        bundle = library/"steamapps/common/Hoop Land/Hoop Land_Data/data.unity3d"
        bundle.parent.mkdir(parents=True)
        bundle.touch()
        (root/"steamapps").mkdir(parents=True)
        (root/"steamapps/libraryfolders.vdf").write_text(
            '"path" "'+str(library).replace("\\","\\\\")+'"', encoding="utf-8")
        self.assertEqual(installation.steamapps([root]),library/"steamapps")

    def test_logo_paths(self):
        logo = self.base/"Workshop Images"/"Example"/"preview.png"
        logo.parent.mkdir(parents=True)
        logo.touch()
        self.assertEqual(_logo_file(self.slot,r"C:\old\Workshop Images\Example\preview.png"),logo)
        for invalid in ("../preview.png","https://example.test/preview.png",r"\\server\preview.png"):
            self.assertIsNone(_logo_file(self.slot,invalid))

    @unittest.skipUnless(os.name=="nt","Windows process API")
    def test_windows_defaults(self):
        self.assertIsInstance(season.game_running(),bool)
        self.assertEqual(season.SAVES,Path.home()/"AppData/LocalLow/Koality Game/Hoop Land/Season Saves")


if __name__=="__main__":
    unittest.main(verbosity=2)
