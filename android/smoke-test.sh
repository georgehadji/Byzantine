#!/usr/bin/env bash
# Installs the app in an emulator, presses play, and checks that the button turns into stop.
set -euo pipefail
image='system-images;android-36;google_apis;x86_64'
app=io.github.georgehadji.byzantine
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
mkdir -p emulator
set +o pipefail # "yes" always ends with a broken pipe
yes | sdkmanager --install emulator "$image" > /dev/null
set -o pipefail
avdmanager create avd --force --name smoke --package "$image" --device pixel_6 < /dev/null
emulator -avd smoke -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > emulator/emulator.log 2>&1 &
trap 'adb logcat -d > emulator/logcat.txt; adb emu kill' EXIT
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'

screen() { adb exec-out uiautomator dump /dev/tty 2>/dev/null || true; }
wait_for() {
  for _ in $(seq 30); do
    screen > emulator/screen.xml
    grep -q "$1" emulator/screen.xml && return
    sleep 2
  done
  adb exec-out screencap -p > emulator/failed.png
  echo "The screen never showed: $1" >&2
  return 1
}

adb install android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Αναπαραγωγή'
adb exec-out screencap -p > emulator/start.png
read -r x1 y1 x2 y2 < <(grep -oP '<node[^>]*text="Αναπαραγωγή"[^>]*bounds="\K[^"]+' emulator/screen.xml | head -1 | tr '][,' '   ')
adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
wait_for 'Διακοπή'
adb exec-out screencap -p > emulator/playing.png
