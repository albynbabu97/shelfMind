# ShelfMind

## Android downloads

Open [Releases](https://github.com/albynbabu97/shelfMind/releases) and choose one APK.

- **ShelfMind-arm64.apk** is the smaller download for ARM64 phones.
- **ShelfMind-universal.apk** also supports 32-bit ARM and x86 emulators.

Both APKs share the same app ID, signing certificate and Android version code.
Native compression reduces download size but Android may extract libraries on installation.

## Publishing

A push to main runs two sequential EAS builds using the repository's EXPO_TOKEN.
The preview profile increments the remote Android version code. The arm64
profile reuses it. Each release consumes two EAS builds. Avoid incrementing the
remote version manually during a release.

The workflow checks the app ID, signing certificate, architectures, compression
and matching version codes before publishing both APKs with SHA256SUMS. The
certificate fingerprint in scripts/build-apks.sh is from the existing EAS APK.
If signing changes, verify upgrade compatibility before updating the fingerprint.

Pull requests touching build configuration run checks without publishing.
Test the release on a phone before distributing widely, especially barcode
scanning, authentication, keyboard handling and cover selection after R8 shrinking.
