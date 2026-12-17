#!/usr/bin/env bash
set -euo pipefail

# Both profiles must use the signing certificate of the existing EAS install.
certificate=8aa2c5d99b4a6a2cde83878f7f598140a12cf9600142bea911ecdfa46d3c4e1e
tools=$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -1)
tools=$(dirname "$tools")
out="$RUNNER_TEMP/apks"
mkdir -p "$out"

build_apk() {
  local profile=$1 apk="$out/ShelfMind-$2.apk" json="$RUNNER_TEMP/$1.json"
  local url signer package
  npx --yes "eas-cli@${EAS_VERSION}" build --platform android --profile "$profile" \
    --non-interactive --wait --json > "$json"
  url=$(jq -er '.[0] | select(.status == "FINISHED") | .artifacts.applicationArchiveUrl // .artifacts.buildUrl' "$json")
  curl --fail --silent --show-error --location --proto '=https' --retry 3 "$url" -o "$apk"
  signer=$("$tools/apksigner" verify --print-certs "$apk" | awk '/^Signer #1 certificate SHA-256 digest:/ {print $NF}')
  [[ "$signer" == "$certificate" ]] || { echo "Unexpected signing certificate for $profile"; exit 1; }
  package=$("$tools/aapt" dump badging "$apk" | sed -n '/^package: /p')
  [[ "$package" == "package: name='com.albynbabu.ShelfMind' "* ]] || { echo "Unexpected app ID"; exit 1; }
  echo "$package" | cut -d"'" -f4 > "$RUNNER_TEMP/$profile.version"
  python3 scripts/check-apk.py "$apk" "$2"
}

# Only preview increments the shared remote Android version code.
build_apk preview universal
build_apk arm64 arm64
cmp "$RUNNER_TEMP/preview.version" "$RUNNER_TEMP/arm64.version"
(cd "$out" && sha256sum *.apk > SHA256SUMS)
