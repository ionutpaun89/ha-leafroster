"""Package an installable component after running the checks from the repository root."""

import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path("custom_components/leafroster")
version = json.loads((root / "manifest.json").read_text())["version"]
if version != json.loads(Path("frontend/package.json").read_text())["version"]:
    raise ValueError("Versions differ")
bundle = root / "frontend/panel.js"
for marker in (
    b"leafroster-panel",
    b"leafroster/care/apply",
    b"leafroster/calendar/list",
    b"lr-transfer",
    b"leafroster/reminders",
):
    if marker not in bundle.read_bytes():
        raise ValueError("Rebuild frontend")
if f"panel.js?v={version}" not in (root / "__init__.py").read_text():
    raise ValueError("Panel cache version differs")
out = Path("dist") / f"leafroster-{version}.zip"
out.parent.mkdir(exist_ok=True)
files = [
    *root.glob("*.py"),
    *root.glob("*.json"),
    *root.glob("brand/*.png"),
    *root.glob("translations/*.json"),
    root / "services.yaml",
    bundle,
    root / "frontend/NOTICE.txt",
]
with ZipFile(out, "w") as archive:
    for path in sorted([*files, Path("LICENSE")]):
        target = root / "LICENSE" if path.name == "LICENSE" else path
        if path.is_symlink():
            raise ValueError("Unexpected symlink")
        if path.suffix == ".json":
            json.loads(path.read_text())
        info = ZipInfo(target.as_posix())
        info.external_attr = 0o100644 << 16
        archive.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(out) as archive:
    if archive.testzip() is not None:
        raise ValueError("Invalid archive")
    print(out, len(archive.namelist()), "files")
