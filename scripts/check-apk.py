"""Check the downloaded APK before sending it to the publishing job."""
from pathlib import Path
import sys
import zipfile

apk = Path(sys.argv[1])
expected = {"arm64-v8a"}
with zipfile.ZipFile(apk) as archive:
    libs = [f for f in archive.infolist()
            if f.filename.startswith("lib/") and f.filename.endswith(".so")]
    actual = {f.filename.split("/")[1] for f in libs}
    if actual != expected:
        sys.exit(f"{apk.name}: expected {expected}, found {actual}")
    for abi in expected:
        runtime = archive.getinfo(f"lib/{abi}/libreactnative.so")
        if runtime.compress_type != zipfile.ZIP_DEFLATED:
            sys.exit(f"{abi}: native library compression missing")
    if archive.testzip():
        sys.exit("Corrupt APK")
print(f"{apk.name}: {apk.stat().st_size / 1_000_000:.2f} MB")
