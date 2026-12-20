# Local patch profile

The checked-in Patcher engine can read and apply the profile format but the
historical Mekit 1.5.9 profile itself is **not included** in this archive. The
old release contains binary difference literals targeting third-party program
files, including native libraries. Those literals and the preferred editable
sources of the changes must be reviewed before wider redistribution.

## Maintaining a private build

For an authorized, locally held copy of the existing v1.2.1 Patcher:

```sh
python3 tools/import_payload.py /path/to/Mekit-Patcher-1.2.1.apk
gradle :app:assembleDebug
```

The importer requires exactly the archived release's SHA-256 and profile hash,
then extracts only its profile into the Git-ignored `local/payload.js`.
This is a recovery/import mechanism, **not** a replacement for publishing
corresponding preferred-form source under GPL where required. It does not fetch
the game or redistribute either APK.

A maintainer with authorization for both base and target APKs can instead use
`python3 tools/create_profile.py BASE.apk AUTHORIZED_TARGET.apk` to create a
local profile. This generic builder does not reproduce the original author's
editable native patches, and its output is not promised to be byte-identical
to the historical profile. The engine handles the texture atlas procedurally;
the generator omits atlas replacements. The profile's generated result should
be tested and reviewed before distribution.

## Format

`payload.js` assigns one JSON object to `globalThis.PATCH`.

- `sha256`: full SHA-256 of the original input archive.
- `records`: changed or new ZIP entries.
- `postRecords`: optional second stage for entries already patched.
- `deleteNames`: exact entry names removed from the output.

A record contains `base` and `result` SHA-256 digests, a `length`, and a
Base64-encoded zlib stream of COPY/LITERAL commands.
COPY (opcode 0) has a source offset and byte count. LITERAL (opcode 1) has a byte
count followed by the bytes. All integer fields are unsigned little-endian
32-bit. The engine checks the source and output hashes.

Generated profiles remain local build inputs. Do not commit them before
reviewing rights and licensing obligations. The original or modified APK,
game assets, signing secrets and other proprietary data are not part of this
source distribution.
