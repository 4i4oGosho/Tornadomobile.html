#!/usr/bin/env bash
# Сглобява android/out/storm-chaser.apk. Нужни са: aapt, apksigner, zipalign, dalvik-exchange (от apt), Java и android.jar.
#   ANDROID_JAR=…/android.jar KEY=…/storm-chaser.p12 KEYPASS=… bash android/build.sh
# android.jar става и от Maven Central: org.robolectric:android-all (Android 15).
# Ключът НЕ е в хранилището. Нова версия, подписана с друг ключ, не се инсталира върху старата и напредъкът се губи.
set -euo pipefail
cd "$(dirname "$0")"; : "${ANDROID_JAR:?}" "${KEY:?}" "${KEYPASS:?}"; export KEYPASS
CODE=$(sed -n 's/.*"version": *"\([0-9]*\)\.\([0-9]*\)".*/\1 \2/p' version.json); set -- $CODE; NAME="$1.$2"; NUM=$(( $1 * 100 + $2 ))
(cd .. && node build.mjs)
rm -rf out; mkdir -p out/classes out/assets; cp ../index.html out/assets/
javac -nowarn --release 8 -classpath "$ANDROID_JAR" -d out/classes $(find src -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^Picked\|warnings\?$' || true
[ -f out/classes/storm/chaser/Main.class ]
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I "$ANDROID_JAR" --min-sdk-version 24 --target-sdk-version 35 --version-code "$NUM" --version-name "$NAME" -0 arsc -F out/raw.apk
(cd out && aapt add raw.apk classes.dex > /dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
apksigner sign --ks "$KEY" --ks-type PKCS12 --ks-pass env:KEYPASS --out out/storm-chaser.apk out/aligned.apk
apksigner verify --verbose out/storm-chaser.apk | head -5; ls -l out/storm-chaser.apk
