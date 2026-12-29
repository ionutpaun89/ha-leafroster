"""Feed Chrome smoke tests real scheduler results using an isolated SQLite file."""

from datetime import date
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from custom_components.leafroster.care import execute
from custom_components.leafroster.repository import Repository
from custom_components.leafroster.transfer import profile_pack

with TemporaryDirectory() as folder:
    repo = Repository(Path(folder) / "smoke.db")
    repo.open()
    plant = repo.create_plant("Lămâi", None)
    for line in sys.stdin:
        payload = json.loads(line)
        if payload and payload.get("plant_ids") == ["1"]:
            payload["plant_ids"] = [plant["id"]]
        if payload and "pack" in payload:
            result = profile_pack(
                repo,
                payload["pack"],
                {},
                date(2026, 6, 1),
                payload["replace"],
                payload["keep"],
                payload.get("confirmation"),
            )
        else:
            result = execute(repo, {}, date(2026, 6, 1), "test", payload)
        print(json.dumps(result), flush=True)
    repo.close()
