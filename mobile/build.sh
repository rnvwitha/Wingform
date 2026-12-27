#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to your Linux Android SDK directory}"
BT="$ANDROID_HOME/build-tools/35.0.0"
JAR="$ANDROID_HOME/platforms/android-35/android.jar"
OUT="$PWD/work/android"
mkdir -p "$OUT" releases
TMP="$(mktemp -d "$OUT/build.XXXXXXXX")"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP"/{classes,dex}
npm run build
"$BT/aapt2" compile --dir mobile/res -o "$TMP/resources.zip"
"$BT/aapt2" link -I "$JAR" --manifest mobile/AndroidManifest.xml -o "$TMP/unsigned.apk" -A mobile/assets --min-sdk-version 26 --target-sdk-version 35 "$TMP/resources.zip"
options=(-g:none -proc:none -encoding UTF-8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$TMP/classes" mobile/src/app/wingform/analyzer/MainActivity.java)
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -1.8 "${options[@]}"
else
  javac -source 8 -target 8 "${options[@]}"
fi
(cd "$TMP/classes" && zip -q -r "$TMP/bytecode.jar" app)
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$TMP/dex" "$TMP/bytecode.jar"
(cd "$TMP/dex" && zip -q "$TMP/unsigned.apk" classes.dex)
"$BT/zipalign" -f 4 "$TMP/unsigned.apk" "$OUT/unsigned-aligned.apk"
umask 077
key="$OUT/local-debug.p12"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storetype PKCS12 -storepass android -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=Android Debug,O=Android,C=US'
fi
apk=releases/Wingform-local.apk
"$BT/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android --v4-signing-enabled false --out "$apk" "$OUT/unsigned-aligned.apk"
"$BT/apksigner" verify --verbose "$apk"
"$BT/zipalign" -c 4 "$apk"
