# ShelfMind

## Android downloads

Download **ShelfMind-arm64.apk** from [Releases](https://github.com/albynbabu97/shelfMind/releases).
New builds support ARM64 Android devices only. They do not run on 32-bit ARM or x86 devices.

## Publishing

Each push to main runs one EAS build with the arm64 profile and increments
the remote Android version code. The workflow verifies the app ID, signing
certificate, ARM64 architecture and native library compression before
publishing the APK and SHA256SUMS. The
certificate fingerprint in scripts/build-apks.sh is from the existing EAS APK.
If signing changes, verify upgrade compatibility before updating the fingerprint.

Pull requests touching build configuration run checks without publishing.
Test the release on a phone before distributing widely, especially barcode
scanning, authentication, keyboard handling and cover selection after R8 shrinking.
