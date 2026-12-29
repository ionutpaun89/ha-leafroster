"""SQLite persistence and lifecycle tests."""

import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from uuid import UUID

from custom_components.leafroster.repository import Repository


class TestRepository(TestCase):
    def setUp(self) -> None:
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "leafroster" / "collection.db"
        self.repo = Repository(self.path)
        self.addCleanup(self.repo.close)

    def test_reload_and_duplicate_labels(self) -> None:
        self.assertFalse(self.path.exists())
        self.repo.open()
        self.repo.open()
        first = self.repo.create_plant("  Lămâi  ", "terrace")
        second = self.repo.create_plant("Lămâi", None)
        self.assertNotEqual(first["id"], second["id"])
        self.assertEqual(UUID(first["id"]).version, 4)
        self.assertEqual(first["name"], "Lămâi")
        self.assertEqual(first["revision"], 1)
        self.repo.close()
        self.repo.close()
        with self.assertRaises(RuntimeError):
            self.repo.list_plants()
        self.repo.open()
        self.assertCountEqual(self.repo.list_plants(), [first, second])

    def test_invalid_input_is_not_saved(self) -> None:
        self.repo.open()
        for invalid in (" ", "x" * 256, "a\x00b"):
            with self.assertRaises(ValueError):
                self.repo.create_plant(invalid, None)
            with self.assertRaises(ValueError):
                self.repo.create_plant("Fern", invalid)
        self.assertEqual(self.repo.list_plants(), [])

    def test_future_version_preserved(self) -> None:
        self.path.parent.mkdir()
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("PRAGMA user_version = 999")
            with self.assertRaisesRegex(RuntimeError, "999"):
                self.repo.open()
            self.assertEqual(db.execute("PRAGMA user_version").fetchone(), (999,))
            self.assertEqual(db.execute("SELECT * FROM sqlite_master").fetchall(), [])

    def test_executor_threads_share_connection(self) -> None:
        self.repo.open()
        with ThreadPoolExecutor(max_workers=4) as pool:
            plants = list(
                pool.map(lambda i: self.repo.create_plant(str(i), "room"), range(32))
            )
        self.assertCountEqual(self.repo.list_plants(), plants)
