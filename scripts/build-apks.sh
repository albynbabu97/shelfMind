#!/usr/bin/env bash
set -euo pipefail

# Use the signing certificate of the existing EAS install.
certificate=8aa2c5d99b4a6a2cde83878f7f598140a12cf9600142bea911ecdfa46d3c4e1e
tools=$(find "$ANDROID_HOME/build-tools" -name apksigner | sort -V | tail -1)
tools=$(dirname "$tools")
out="$RUNNER_TEMP/apks"
mkdir -p "$out"

apk="$out/ShelfMind-arm64.apk"
json="$RUNNER_TEMP/arm64.json"
npx --yes "eas-cli@${EAS_VERSION}" build --platform android --profile arm64 \
  --non-interactive --wait --json > "$json"
url=$(jq -er '.[0] | select(.status == "FINISHED") | .artifacts.applicationArchiveUrl // .artifacts.buildUrl' "$json")
curl --fail --silent --show-error --location --proto '=https' --retry 3 "$url" -o "$apk"
"$tools/apksigner" verify --print-certs "$apk" |
  awk -v expected="$certificate" -f scripts/check-signer.awk
package=$("$tools/aapt" dump badging "$apk" | sed -n '/^package: /p')
[[ "$package" == "package: name='com.albynbabu.ShelfMind' "* ]] || { echo "Unexpected app ID"; exit 1; }
code=$(echo "$package" | cut -d"'" -f4)
[[ "$code" =~ ^[1-9][0-9]*$ ]] || exit 1
echo "$code" > "$out/version-code"
python3 scripts/check-apk.py "$apk"
(cd "$out" && sha256sum ShelfMind-arm64.apk > SHA256SUMS)
