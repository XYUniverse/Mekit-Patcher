# Mekit Patcher

An unofficial, offline Android patching tool maintained by **XYUniverse**.
Mekit Patcher checks a supported original APK, applies a local patch profile
and exports the resulting APK with device-local signing.

> **Source preparation status — v1.2.1:** This is the reconstructed Patcher
> engineering source, not a byte-identical release rebuild. The historical
> game-specific binary delta data is intentionally excluded pending a rights
> and preferred-source review. See [Local patch profile](patches/README.md) and
> [release checklist](RELEASE_CHECKLIST.md). The native Android build and UI
> require device testing before a new public release.

## Development checkpoint 01

New independent C++17 reference mechanics are under [extensions/](extensions/README.md).
They are not integrated into the historical APK; this archive is a development
checkpoint and does not resolve the missing historical corresponding source.
See the [release checklist](RELEASE_CHECKLIST.md) for the remaining release work.

## Features

- Offline processing: no network, external storage or installation permission.
- Exact SHA-256 validation of supported input.
- Entry-level validation, procedural texture generation, and APK v2 signing.
- Persistent per-device Android Keystore identity; no shared signing private key.
- English (default), Russian, Simplified Chinese and Traditional Chinese.
- Manual APK export with saved-location notification.

## Supported input

Mekorama **1.7.2 (44)** — package `com.martinmagni.mekorama`, ARM64 and ARMv7.

Expected file size: 13,099,347 bytes. Expected SHA-256:

```text
04e542658eb554236664f256210965d69bc353264bd1fd2d0f61a792a311ff0d
```

Use an authorized original APK. [Version information on APKMirror](https://www.apkmirror.com/apk/martin-magni/mekorama/mekorama-1-7-2-release/mekorama-1-7-2-android-apk-download/)
lists the matching original file hash. APKMirror is an independent third-party
archive; this project is not affiliated with it. The game is not hosted here.

## Build the Android source

Requirements: JDK 17, Gradle 8.9, Android SDK Platform 35, Android SDK Build Tools
34.0.0, Python 3.9+ for the profile tools, and a recent Android System WebView
with Web Crypto and Compression Streams support. Android SDK setup may require
network access; the built Patcher itself is offline.

This project uses Android Gradle Plugin 8.7.3. A Gradle wrapper binary is not
bundled. Install Gradle 8.9 or generate a local wrapper with
`gradle wrapper --gradle-version 8.9`.

### Build with synthetic input

Set `ANDROID_HOME` to the SDK path, then run the same build used by GitHub Actions:

```sh
python3 tools/create_build_fixture.py
gradle :app:assembleDebug -PmekitPayload=local/build-fixture/payload.js
```

On Windows, use `python` or `py -3` for the first command. The generated profile
contains text fixtures for build verification. The output is
`app/build/outputs/apk/debug/app-debug.apk`.

### Build with a local patch profile

1. Set `ANDROID_HOME` or create ignored `local.properties` with the local
   Android SDK path.
2. Prepare a **local, authorized patch profile** according to
   [patches/README.md](patches/README.md). The build deliberately refuses to
   proceed without it.
3. Run:
   ```sh
   gradle :app:assembleDebug
   ```
4. The APK is in `app/build/outputs/apk/debug/`. Debug uses the
   `app.mekit.patcher.debug` package to avoid overwriting the existing app
   and its device-local signing identity.

Run `gradle :app:assembleRelease` for an unsigned release artifact. Sign with
your own local release key through Android Studio or the Android SDK signing
tools; do not commit the keystore, password or signing private key. A fork's
signature will differ from the official Patcher's and cannot overwrite it.
The runtime generates/retains a separate key for its own output packages.

## How to use

1. Choose the verified original APK.
2. Apply the patch.
3. Export the resulting APK to a location selected in Android's file picker.
4. Install the resulting APK manually, after checking it independently.

The Patcher does not silently install or delete APKs. Keep the Patcher and
its app data if you need to update output packages signed by the same local
key. Uninstalling the Patcher can destroy its key, so back up your levels
and saves before changing installations.

## Tests

The synthetic tests do not require any game assets or patch profile:

```sh
node tests/engine.test.cjs
python3 tests/profile_test.py
node tests/ui.test.cjs
sh extensions/test.sh  # requires a C++17 compiler
```

They exercise the engine with generated ZIP fixtures, reject a bad input,
and check the local profile builder. They do not replace testing on a
real Android device. See [CHANGELOG.md](CHANGELOG.md).

## License and attribution

Original Patcher code in this repository is licensed under the **GNU General
Public License v3.0 only** (SPDX: GPL-3.0-only). See [LICENSE](LICENSE) and
[NOTICE.md](NOTICE.md). Third-party material is not relicensed by this notice.

Mekit Patcher is an unofficial, independent project and is not affiliated with,
endorsed by, or authorized by Martin Magni AB or Fancade AB. The original
Mekorama application and its proprietary assets are not included or relicensed.
