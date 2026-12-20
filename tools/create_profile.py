#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
# Copyright (c) 2026 XYUniverse
"""Create a local COPY/LITERAL profile from two user-owned or authorized ZIP/APK inputs."""
import argparse
import base64
import hashlib
import json
import struct
import zlib
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = "04e542658eb554236664f256210965d69bc353264bd1fd2d0f61a792a311ff0d"

def digest(b):
    return hashlib.sha256(b).hexdigest()

def signature(name):
    return name.upper().startswith("META-INF/") and name.upper().endswith(
        (".SF", ".RSA", ".DSA", ".EC", ".MF"))

def record(base, target):
    # A simple deterministic same-offset delta. Uses only source offsets and
    # differences from the supplied target; no third-party bytes are embedded here.
    p = bytearray()
    i = 0
    common = min(len(base), len(target))
    while i < common:
        j = i
        while j < common and base[j] == target[j]:
            j += 1
        if j - i >= 12:
            p += b"\0" + struct.pack("<II", i, j-i)
            i = j
            continue
        j = i + 1
        while j < common and not (j+12 <= common and base[j:j+12] == target[j:j+12]):
            j += 1
        # Merge into an appended tail when appropriate.
        if j == common:
            j = len(target)
        p += b"\1" + struct.pack("<I", j-i) + target[i:j]
        i = j
    if i < len(target):
        p += b"\1" + struct.pack("<I", len(target)-i) + target[i:]
    return {"base": digest(base), "result": digest(target), "length": len(target),
            "data": base64.b64encode(zlib.compress(p, 9)).decode("ascii")}

def build(base_path, target_path, expected):
    raw = base_path.read_bytes()
    if digest(raw) != expected:
        raise ValueError("Base file SHA-256 does not match the approved value")
    with zipfile.ZipFile(base_path) as base, zipfile.ZipFile(target_path) as target:
        for z in (base, target):
            if len(z.namelist()) != len(set(z.namelist())):
                raise ValueError("Duplicate ZIP entry names")
        a = {n for n in base.namelist() if not signature(n) and not n.endswith("/")}
        b = {n for n in target.namelist() if not signature(n) and not n.endswith("/")}
        # The released engine applies its own procedural atlas transformation
        # on its input. Do not copy/rasterize the target atlas into the profile.
        atlas = "assets/t_atlas.png"
        if (atlas in a) != (atlas in b):
            raise ValueError("Both archives must agree on atlas presence")
        changes = {}
        for n in sorted(b):
            if n == atlas:
                continue
            old = base.read(n) if n in a else b""
            new = target.read(n)
            if old != new or n not in a:
                changes[n] = record(old,new)
        return {"sha256": expected, "records": changes, "postRecords": {},
                "deleteNames": sorted(a-b)}

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("base", type=Path)
    ap.add_argument("authorized_target", type=Path)
    ap.add_argument("--expected-sha256", default=EXPECTED)
    ap.add_argument("--local-name", default="payload.js", help="Filename in ignored local/ directory")
    args = ap.parse_args()
    if Path(args.local_name).name != args.local_name or not args.local_name.endswith(".js"):
        ap.error("Use a simple .js filename")
    result = build(args.base, args.authorized_target, args.expected_sha256)
    dest = ROOT/"local"/args.local_name
    dest.parent.mkdir(exist_ok=True)
    if dest.exists():
        ap.error("Refusing to overwrite existing local profile.")
    dest.write_text("globalThis.PATCH="+json.dumps(result,separators=(",",":"))+";\n",encoding="utf-8")
    print(f"Local profile: {dest.relative_to(ROOT)}")
    print(f"{len(result['records'])} modified/new entries; {len(result['deleteNames'])} removed entries.")
    print("This is a locally generated profile, not a guarantee of exact historical release equivalence.")
    print("Only distribute patch data that you have the rights to distribute.")

if __name__ == "__main__":
    main()
