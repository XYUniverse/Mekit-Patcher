#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
# Copyright (c) 2026 XYUniverse
"""Recover a local, verified profile from a locally supplied v1.2.1 release."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import zipfile

APK_SHA256 = "2a0fe17981c007a77663e67d5ba6b1c088b248f6f1e82c27e691c3222f354dbb"
PROFILE_SHA256 = "434de086b2c8e95f55826a02b9b60543a621fdce3f413c3a05ae2c82c2074cd5"
BASE_SHA256 = "04e542658eb554236664f256210965d69bc353264bd1fd2d0f61a792a311ff0d"
ROOT = Path(__file__).resolve().parents[1]

def digest(b):
    return hashlib.sha256(b).hexdigest()

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("patcher_apk", type=Path, help="Your local Mekit Patcher v1.2.1 APK")
    args = ap.parse_args()
    apk = args.patcher_apk.read_bytes()
    if digest(apk) != APK_SHA256:
        ap.error("The supplied archive is not the exact v1.2.1 release.")
    with zipfile.ZipFile(args.patcher_apk) as z:
        data = z.read("assets/payload.js")
    if digest(data) != PROFILE_SHA256:
        ap.error("Embedded profile hash mismatch.")
    prefix = b"globalThis.PATCH="
    if not data.startswith(prefix) or not data.rstrip().endswith(b";"):
        ap.error("Unexpected profile format.")
    profile = json.loads(data[len(prefix):].rstrip().removesuffix(b";"))
    if profile["sha256"] != BASE_SHA256 or set(profile) != {"sha256","records","postRecords","deleteNames"}:
        ap.error("Unexpected profile metadata.")
    out = ROOT / "local" / "payload.js"
    out.parent.mkdir(exist_ok=True)
    if out.exists() and out.read_bytes() != data:
        ap.error("A different local/payload.js already exists; move it before importing.")
    if not out.exists():
        # No file is ever written into the public app/src/main/assets tree.
        out.write_bytes(data)
        if os.name == "posix":
            os.chmod(out, 0o600)
    print("Verified profile saved to local/payload.js (ignored by Git).")
    print("Do not publish this file before the third-party rights review.")

if __name__ == "__main__":
    main()
