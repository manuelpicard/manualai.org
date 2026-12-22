#!/usr/bin/env bash
# Installiert zwei Apps im laufenden Emulator, öffnet sie und prüft, dass Chrome die Seite im Vollbild zeigt.
# Aufruf: emulator-test.sh <Ordner mit den APKs>
set -euo pipefail
PACKAGES="$1"
ADB="$ANDROID_HOME/platform-tools/adb"
ORIGIN=https://app.manualai.org
mkdir -p shots

"$ADB" root > /dev/null; "$ADB" wait-for-device
"$ADB" shell pm list packages | grep -q com.android.chrome || { echo 'Chrome fehlt im Emulator'; exit 1; }
"$ADB" shell dumpsys package com.android.chrome | grep -m1 versionName
# Chrome ohne Begrüßung. Das Testpaket hat einen Wegwerf-Schlüssel, der nicht in assetlinks.json stehen kann,
# deshalb wird die Prüfung der Zugehörigkeit nur hier im Emulator übersprungen.
"$ADB" shell "echo 'chrome --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=$ORIGIN' > /data/local/tmp/chrome-command-line"
"$ADB" shell am set-debug-app --persistent com.android.chrome
"$ADB" shell am force-stop com.android.chrome

open_app() { # Variante Paketname
  "$ADB" install -r "$(ls "$PACKAGES"/app-"$1"-debug.apk)" > /dev/null
  "$ADB" shell monkey -p "$2" -c android.intent.category.LAUNCHER 1 > /dev/null
  sleep 25
  "$ADB" exec-out screencap -p > "shots/$1.png"
  "$ADB" shell dumpsys activity activities | grep -E 'topResumedActivity|ResumedActivity:' | head -2
  "$ADB" shell dumpsys activity activities | grep -m1 -q 'topResumedActivity.*com.android.chrome' || { echo "$1: Seite wurde nicht geöffnet"; exit 1; }
}
open_app mydog org.manualai.mydog
open_app riftvanguard org.manualai.riftvanguard
