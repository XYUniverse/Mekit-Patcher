#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Generate an Android build fixture from synthetic text."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo

from create_profile import ROOT, build, digest


def main():
    directory = ROOT / "local" / "build-fixture"
    directory.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=directory) as temporary:
        staging = Path(temporary)
        base_path = staging / "base.zip"
        target_path = staging / "target.zip"
        # 固定 ZIP 条目时间，让输入文件的校验值在每次构建时一致。
        with ZipFile(base_path, "w") as base:
            base.writestr(ZipInfo("fixture/change.txt"), "before")
            base.writestr(ZipInfo("fixture/remove.txt"), "removed")
        with ZipFile(target_path, "w") as target:
            target.writestr(ZipInfo("fixture/change.txt"), "after")
            target.writestr(ZipInfo("fixture/add.txt"), "added")

        profile = build(base_path, target_path, digest(base_path.read_bytes()))
        payload = staging / "payload.js"
        contents = "globalThis.PATCH=" + json.dumps(profile, separators=(",", ":")) + ";\n"
        payload.write_bytes(contents.encode("utf-8"))
        for item in (base_path, target_path, payload):
            item.replace(directory / item.name)
    print((directory / payload.name).relative_to(ROOT).as_posix())


if __name__ == "__main__":
    main()
