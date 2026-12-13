import hashlib
import io
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "scripts/deploy-tiles.sh"


class DeployReleaseTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "scripts").mkdir()
        shutil.copy(SCRIPT, self.root / "scripts" / "deploy-tiles.sh")
        (self.root / ".env.prod").touch()
        (self.root / "valhalla_data/releases/legacy").mkdir(parents=True)
        (self.root / "valhalla_data/current").symlink_to("releases/legacy")
        bin_dir = self.root / "bin"
        bin_dir.mkdir()
        docker = bin_dir / "docker"
        docker.write_text(
            '#!/bin/sh\n'
            'echo "$*" >> "$DOCKER_LOG"\n'
            'case "$*" in *"/route"*) printf "%s\\n" "$ROUTE_RESULT";; esac\n'
        )
        docker.chmod(0o755)
        sleep = bin_dir / "sleep"
        sleep.write_text("#!/bin/sh\n")
        sleep.chmod(0o755)
        self.archive = self.root / "graph.tar"
        files = {
            "valhalla_tiles.tar": b"tiles",
            "valhalla.json": b"{}",
            "admins.sqlite": b"admins",
            "timezones.sqlite": b"timezones",
            "valhalla-image.txt": b"ghcr.io/valhalla/valhalla-scripted:3.9.3\n",
        }
        with tarfile.open(self.archive, "w") as tar:
            for name, content in files.items():
                info = tarfile.TarInfo(name)
                info.size = len(content)
                tar.addfile(info, io.BytesIO(content))
        digest = hashlib.sha256(self.archive.read_bytes()).hexdigest()
        Path(f"{self.archive}.sha256").write_text(f"{digest}  graph.tar\n")
        self.env = os.environ | {
            "PATH": f"{bin_dir}:{os.environ['PATH']}",
            "DOCKER_LOG": str(self.root / "docker.log"),
            "VALHALLA_SMOKE_ROUTE": '{"locations":[{},{}],"costing":"auto"}',
            "ROUTE_RESULT": '{"trip":{"status":0,"legs":[{}]}}',
        }

    def run_deploy(self):
        return subprocess.run(
            ["bash", str(self.root / "scripts/deploy-tiles.sh"), str(self.archive)],
            cwd=self.root, env=self.env, capture_output=True, text=True,
        )

    def test_promotes_healthy_release(self):
        result = self.run_deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotEqual(os.readlink(self.root / "valhalla_data/current"), "releases/legacy")
        self.assertTrue((self.root / "valhalla_data/current/valhalla_tiles.tar").is_file())

    def test_success_keeps_only_current_and_previous_managed_releases(self):
        releases = self.root / "valhalla_data/releases"
        old = releases / "release.ABC123xy"
        old.mkdir()
        (old / "tiles").write_text("old")
        unrelated = releases / "unrelated"
        unrelated.mkdir()
        (releases / "release.LINK1234").symlink_to(unrelated)

        result = self.run_deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        first = (self.root / "valhalla_data/current").resolve()
        self.assertFalse(old.exists())
        self.assertTrue((releases / "legacy").is_dir())
        self.assertTrue(unrelated.is_dir())
        self.assertTrue((releases / "release.LINK1234").is_symlink())

        result = self.run_deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        current = (self.root / "valhalla_data/current").resolve()
        self.assertNotEqual(first, current)
        self.assertTrue(first.is_dir())
        self.assertFalse((releases / "legacy").exists())
        self.assertTrue(unrelated.is_dir())
        self.assertTrue((releases / "release.LINK1234").is_symlink())


    def test_failed_route_restores_previous_release(self):
        old = self.root / "valhalla_data/releases/release.ABC123xy"
        old.mkdir()
        self.env["ROUTE_RESULT"] = '{"trip":{"status":1,"legs":[]}}'
        result = self.run_deploy()
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(os.readlink(self.root / "valhalla_data/current"), "releases/legacy")
        self.assertIn("restoring", result.stderr)
        self.assertTrue(old.is_dir())


    def test_cleanup_failure_does_not_roll_back_healthy_release(self):
        old = self.root / "valhalla_data/releases/release.ABC123xy"
        old.mkdir()
        rm = self.root / "bin/rm"
        rm.write_text("#!/bin/sh\nexit 1\n")
        rm.chmod(0o755)
        result = self.run_deploy()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("new release remains active", result.stderr)
        self.assertNotEqual(os.readlink(self.root / "valhalla_data/current"), "releases/legacy")
        self.assertTrue(old.is_dir())
        self.assertTrue((self.root / "valhalla_data/releases/legacy").is_dir())

    def test_preserves_previous_release_through_alias(self):
        releases = self.root / "valhalla_data/releases"
        previous = releases / "release.ABC123xy"
        previous.mkdir()
        (releases / "alias").symlink_to(previous)
        current = self.root / "valhalla_data/current"
        current.unlink()
        current.symlink_to("releases/alias")
        result = self.run_deploy()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertTrue(previous.is_dir())
        self.assertFalse((releases / "legacy").exists())

    def test_rejects_current_outside_releases_before_stopping_service(self):
        current = self.root / "valhalla_data/current"
        current.unlink()
        current.symlink_to("releases")
        result = self.run_deploy()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("directly inside", result.stderr)
        self.assertFalse((self.root / "docker.log").exists())


    def test_bad_checksum_does_not_stop_service(self):
        Path(f"{self.archive}.sha256").write_text(f"{'0' * 64}  graph.tar\n")
        result = self.run_deploy()
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((self.root / "docker.log").exists())


if __name__ == "__main__":
    unittest.main()
