#!/usr/bin/env bash
# Installiert zwei Apps im laufenden Emulator, öffnet sie und prüft, dass Chrome die Seite im Vollbild zeigt.
# Braucht Python mit Pillow.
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

on_top() { "$ADB" shell dumpsys activity activities | grep -m1 'topResumedActivity' || true; }

# Der Startbildschirm ist oben einfarbig. Erst wenn dort mehr zu sehen ist, steht die Seite da.
page_visible() {
  "$ADB" exec-out screencap -p > "shots/$1.png"
  python3 -c "
import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGB'); w, h = i.size
sys.exit(len(i.crop((0, h * 8 // 100, w, h * 30 // 100)).getcolors(1 << 24)) < 20)" "shots/$1.png"
}

open_app() { # Variante Paketname
  "$ADB" install -r "$(ls "$PACKAGES"/app-"$1"-debug.apk)" > /dev/null
  "$ADB" logcat -c
  "$ADB" shell am start -W -n "$2/com.google.androidbrowserhelper.trusted.LauncherActivity" -a android.intent.action.MAIN -c android.intent.category.LAUNCHER
  for _ in $(seq 1 30); do
    case "$(on_top)" in *com.android.chrome*) if page_visible "$1"; then
      echo "$1: Seite ist sichtbar. Texte darauf:"
      { "$ADB" exec-out uiautomator dump /dev/tty | grep -oE 'text="[^"]+"' | head -12; } || true
      return
    fi ;; esac
    sleep 4
  done
  echo "$1: Seite wurde nicht geöffnet"
  on_top
  "$ADB" logcat -d -b crash | tail -60
  "$ADB" logcat -d | grep -E "ActivityTaskManager|TWA|$2" | tail -40
  exit 1
}
open_app mydog org.manualai.mydog
open_app riftvanguard org.manualai.riftvanguard
