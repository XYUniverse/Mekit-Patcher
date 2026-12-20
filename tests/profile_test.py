#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
# Copyright (c) 2026 XYUniverse
import base64
import importlib.util
from pathlib import Path
import struct
import tempfile
import zipfile
import zlib
import random

ROOT = Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("create_profile",ROOT/"tools/create_profile.py")
mod=importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

def apply(base,r):
    assert mod.digest(base)==r["base"]
    p=zlib.decompress(base64.b64decode(r["data"]))
    out=bytearray()
    i=0
    while i<len(p):
        op=p[i];i+=1
        if op==0:
            off,n=struct.unpack_from("<II",p,i);i+=8
            assert off+n<=len(base)
            out+=base[off:off+n]
        elif op==1:
            n,=struct.unpack_from("<I",p,i);i+=4
            assert i+n<=len(p)
            out+=p[i:i+n];i+=n
        else:
            raise AssertionError(op)
    assert len(out)==r["length"] and mod.digest(out)==r["result"]
    return bytes(out)

for a,b in [(b"",b""),(b"",b"x"),(b"x",b""),(b"abc",b"axc"),(b"a"*100,b"a"*80+b"x"*6),(b"x"*5,b"y"*500),(b"same",b"same")]:
    assert apply(a,mod.record(a,b))==b
rng=random.Random(42)
for n in range(100):
    a=rng.randbytes(rng.randrange(1,500))
    b=bytearray(a)
    b[rng.randrange(len(b))]=rng.randrange(256)
    b.extend(rng.randbytes(rng.randrange(0,30)))
    assert apply(a,mod.record(a,bytes(b)))==bytes(b)
with tempfile.TemporaryDirectory() as tmp:
    a=Path(tmp)/"a.zip";b=Path(tmp)/"b.zip"
    with zipfile.ZipFile(a,"w") as z:
        z.writestr("same","same");z.writestr("mod","old");z.writestr("drop","x")
    with zipfile.ZipFile(b,"w") as z:
        z.writestr("same","same");z.writestr("mod","new");z.writestr("add","y")
    p=mod.build(a,b,mod.digest(a.read_bytes()))
    assert set(p["records"])=={"mod","add"} and p["deleteNames"]==["drop"]
    assert apply(b"old",p["records"]["mod"])==b"new"
    assert apply(b"",p["records"]["add"])==b"y"
    try:mod.build(a,b,"0"*64)
    except ValueError:pass
    else:raise AssertionError("wrong source accepted")
print("PASS: deterministic profile generator, round trips, add/remove, wrong hash.")
