"""Check the compiled bundle, rather than only the Android source asset directory."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
bundle = root / "android/app/build/outputs/bundle/release/app-release.aab"
mapping = root / "android/app/build/outputs/mapping/release/mapping.txt"
assert bundle.is_file(), "Release AAB not found"
assert mapping.is_file() and mapping.stat().st_size > 0, "R8 mapping missing"
files = [p for p in dist.rglob("*") if p.is_file()]
assert files, "No current web assets"
with ZipFile(bundle) as z:
    names = set(z.namelist())
    assert "base/manifest/AndroidManifest.xml" in names
    for path in files:
        name = "base/assets/public/" + path.relative_to(dist).as_posix()
        assert name in names, f"Missing bundled asset: {name}"
        assert sha256(path.read_bytes()).digest() == sha256(z.read(name)).digest(), f"Stale asset: {name}"
print(f"Verified {len(files)} current web assets inside {bundle.name}; R8 mapping exists.")
