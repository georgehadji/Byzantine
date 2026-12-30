#!/usr/bin/env bash
# Installs the app in an emulator and checks playing, pausing, leaving and reopening it.
set -euo pipefail
image='system-images;android-36;google_apis;x86_64'
app=io.github.georgehadji.byzantine
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd" # avdmanager and the emulator otherwise look in different places
mkdir -p emulator "$ANDROID_AVD_HOME"
set +o pipefail # "yes" always ends with a broken pipe
yes | sdkmanager --install emulator "$image" > /dev/null
set -o pipefail
avdmanager create avd --force --name smoke --package "$image" --device pixel_6 < /dev/null
emulator -avd smoke -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect > emulator/emulator.log 2>&1 &
trap 'timeout 20 adb logcat -d > emulator/logcat.txt; timeout 20 adb emu kill' EXIT
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'

screen() { adb exec-out uiautomator dump /dev/tty 2>/dev/null || true; }
wait_for() { # text, tries
  echo "$(date +%T) waiting for: $1" # shows how far the test came if the emulator itself fails
  for _ in $(seq "${2:-30}"); do
    screen > emulator/screen.xml
    grep -q "$1" emulator/screen.xml && return
    sleep 2
  done
  adb exec-out screencap -p > emulator/failed.png
  echo "The screen never showed: $1" >&2
  return 1
}

tap() {
  local x1 y1 x2 y2
  wait_for "text=\"$1\""
  read -r x1 y1 x2 y2 < <(grep -oP "<node[^>]*text=\"$1\"[^>]*bounds=\"\K[^\"]+" emulator/screen.xml | head -1 | tr '][,' '   ')
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}

# The emulator's software graphics twice crashed on the host while a panel rose; without animations it draws less.
for scale in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global "$scale" 0; done

adb install android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Αναπαραγωγή'
wait_for 'Τοῦ λίθου σφραγισθέντος ὑπὸ τῶν Ἰουδαίων' # the words under the neumes
adb exec-out screencap -p > emulator/start.png
note='text="\(Νη\|Πα\|Βου\|Γα\|Δι\|Κε\|Ζω\)[",]' # shown only once the first sound has arrived
if grep -q "$note" emulator/screen.xml; then echo 'A note is shown before playing' >&2; exit 1; fi
tap 'Αναπαραγωγή'
wait_for "$note"
adb exec-out screencap -p > emulator/playing.png

awake() { adb shell dumpsys window windows | grep -q 'KEEP_SCREEN_ON'; }
awake || { echo 'The screen may switch off while a melody plays' >&2; exit 1; }

# Pulling out the headphones pauses the melody at its place. Only the system may send this message, so root sends it.
adb shell su 0 am broadcast -a android.media.AUDIO_BECOMING_NOISY
wait_for 'Αναπαραγωγή' 5
grep -q "$note" emulator/screen.xml || { echo 'The pause lost the place' >&2; exit 1; }
if awake; then echo 'The screen stays on after a pause' >&2; exit 1; fi
tap 'Αναπαραγωγή'
wait_for 'Παύση'

# Leaving the app pauses it too.
adb shell input keyevent HOME
left=
for _ in $(seq 20); do # a slow emulator needs time; returning before Android has hidden the app proves nothing
  if adb shell dumpsys activity "$app/.MainActivity" | grep -q 'mStopped=true'; then left=1; break; fi
  sleep 1
done
[ "$left" ] || { echo 'Android never hid the app' >&2; exit 1; }
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Αναπαραγωγή' 3
wait_for "$note" 3

# The chosen hymn survives when Android closes the app.
tap 'Ήχος Α΄[^"]*'
tap 'Βαρύς'
adb exec-out screencap -p > emulator/choose.png
tap 'Κατέλυσας τῷ Σταυρῷ σου[^"]*'
wait_for 'Ήχος Βαρύς'
adb shell am force-stop "$app"
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Ήχος Βαρύς'

# The scales are there to practise, with their intervals.
tap 'Ήχος Βαρύς[^"]*'
tap 'Εξάσκηση: κλίμακες και χρόες'
tap 'Διατονική[^"]*'
wait_for 'Διατονική Νη 12 Πα 10 Βου 8'

# Reading a printed page asks for a photo, and leaving that without one changes nothing.
tap 'Διατονική[^"]*'
tap 'Α΄' # a short list, so what stands under it is in sight
tap 'Διάβασε παρτιτούρα από φωτογραφία'
opened=
for _ in $(seq 20); do
  if adb shell dumpsys activity activities | grep -qE 'topResumedActivity.*(Chooser|Resolver|picker|documentsui)'; then opened=1; break; fi
  sleep 1
done
adb exec-out screencap -p > emulator/choose-photo.png
[ "$opened" ] || { echo 'Android never offered a photo' >&2; exit 1; }
adb shell input keyevent BACK
wait_for 'Διάβασε παρτιτούρα από φωτογραφία'
adb shell input keyevent BACK # closes the panel, not the app
wait_for 'Αναπαραγωγή'

# Pictures to look at: sideways, with large system text, in the dark theme, and the icon as Android draws it.
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
sleep 5
adb exec-out screencap -p > emulator/sideways.png
adb shell settings put system user_rotation 0
adb shell settings put system font_scale 1.5
adb shell pm clear "$app" # back to the first hymn
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Τοῦ λίθου σφραγισθέντος ὑπὸ τῶν Ἰουδαίων'
adb exec-out screencap -p > emulator/large-text.png
adb shell settings put system font_scale 1.0
adb shell cmd uimode night yes
sleep 5
adb exec-out screencap -p > emulator/dark.png
adb shell cmd uimode night no
adb shell am start -W -a android.settings.APPLICATION_DETAILS_SETTINGS -d "package:$app"
wait_for 'Βυζαντινή Μουσική'
adb exec-out screencap -p > emulator/icon.png
