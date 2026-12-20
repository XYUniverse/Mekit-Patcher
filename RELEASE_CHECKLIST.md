# Maintainer release checklist (before public publication)

This package is a source-preparation candidate, not a claim of a complete
corresponding source release of the historical signed APK.

- [ ] Review the copyright scope of all code and the original Patcher icons.
- [ ] Recover editable source/build inputs for the historical patch profile
      wherever required (including its native change logic).
- [ ] Review binary delta literals and their source; do not distribute copied
      game content without permission. If authorization is unavailable, keep
      the project limited to the independently licensed Patcher framework and
      separately obtained authorized inputs.
- [ ] Ensure any distributed GPL-covered executable offers complete corresponding
      source for its actual release; importing a binary blob alone is not a
      substitute for preferred-form source.
- [x] Build and verify a debug APK from the clean source bundle using JDK 17,
      Gradle 8.9, Android SDK 35 and the generated synthetic profile.
- [ ] Test four languages, file chooser, successful/canceled export, Toast,
      rejection of nonmatching inputs, device-local signing and legacy key
      migration on a real Android device.
- [x] Confirm the verified Patcher debug APK requests no package install or network permissions.
- [ ] Inspect `git diff --cached --stat` and the complete staged file list.
      Never upload the original game, patched game, private profile, keystore,
      credentials or generated build outputs.
- [ ] Sign the release locally; verify with Android SDK `apksigner verify`.
- [ ] Compute SHA-256 for the actual released APK, link the matching source tag
      and include license/attribution notices.
- [ ] Publish only once all applicable rights and source-completeness checks
      are resolved.

Suggested repository name: `Mekit-Patcher`.
Suggested license: `GPL-3.0-only` (v3.0 exactly; not "or later").
Use GitHub Releases for actual Patcher APK binaries rather than committing them.
