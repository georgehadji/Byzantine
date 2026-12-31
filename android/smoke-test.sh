#!/usr/bin/env bash
# Installs the app in an emulator and checks playing, pausing, leaving, reopening and updating it.
# test-apk/ holds two versions made for http://localhost:8123/; see .github/workflows/android.yml.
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

# Offers the second version, as GitHub does for the real app.
mkdir -p releases && cp test-apk/2.apk releases/byzantine.apk
echo "{\"code\": 2, \"name\": \"0.2\", \"bytes\": $(stat -c %s releases/byzantine.apk)}" > releases/version.json
python3 -m http.server 8123 --bind 127.0.0.1 --directory releases > emulator/releases.log 2>&1 &
releases=$!
trap 'timeout 20 adb logcat -d > emulator/logcat.txt; timeout 20 adb emu kill; kill $releases' EXIT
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

tap() { # a text, or an attribute with its value
  local x1 y1 x2 y2 what="text=\"$1\""
  [[ $1 != *=* ]] || what=$1
  wait_for "$what"
  read -r x1 y1 x2 y2 < <(grep -oP "<node[^>]*$what[^>]*bounds=\"\K[^\"]+" emulator/screen.xml | head -1 | tr '][,' '   ')
  adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}

# Moves a long panel until this stands clear of its heading and of the screen's lower edge. The drags are slow, because a
# quick one glides on for another distance each time. A place counts only when Android tells the same one twice.
bring() {
  local x1 y1 x2 y2 middle before=
  for _ in $(seq 30); do
    wait_for "text=\"$1\""
    read -r x1 y1 x2 y2 < <(grep -oP "<node[^>]*text=\"$1\"[^>]*bounds=\"\K[^\"]+" emulator/screen.xml | head -1 | tr '][,' '   ')
    middle=$(((y1 + y2) / 2))
    echo "  it stands at $middle"
    if [ "$middle" != "$before" ]; then before=$middle; sleep 1; continue; fi
    before=
    if [ "$middle" -gt 1900 ]; then adb shell input swipe 500 1800 500 1000 1000
    elif [ "$middle" -lt 500 ]; then adb shell input swipe 500 1000 500 1500 1000
    else return 0; fi
  done
}

# The emulator's software graphics twice crashed on the host while a panel rose; without animations it draws less.
for scale in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global "$scale" 0; done

adb reverse tcp:8123 tcp:8123
adb install test-apk/1.apk
adb shell am start -W -n "$app/.MainActivity"

# On an English phone the app speaks English until the user chooses Greek.
wait_for 'First Mode'
adb exec-out screencap -p > emulator/english.png
tap 'Settings[^"]*'
tap 'Ελληνικά'
wait_for 'Ρυθμίσεις'
adb exec-out screencap -p > emulator/settings.png
adb shell input keyevent BACK
wait_for 'Αναπαραγωγή'
wait_for 'Τοῦ λίθου σφραγισθέντος ὑπὸ τῶν Ἰουδαίων' # the words under the neumes
adb exec-out screencap -p > emulator/start.png
note='text="\(Νη\|Πα\|Βου\|Γα\|Δι\|Κε\|Ζω\)\(΄\)\?[",]' # shown only once the first sound has arrived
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

# A melody is found by typing, in Latin letters too, and the keyboard leaves the results in sight.
tap 'Ήχος Βαρύς[^"]*'
tap 'Αναζήτηση με τίτλο[^"]*'
sleep 2
adb shell input text cherouvikon%svarys%sfokaeus
wait_for 'Ένα μέλος'
sleep 1
adb exec-out screencap -p > emulator/search.png
tap 'Αγαπημένο: Χερουβικόν[^"]*'
tap 'Χερουβικόν[^"]*'
wait_for 'Ήχος Βαρύς Χερουβικόν'
tap 'Ήχος Βαρύς[^"]*'
tap 'Αγαπημένα και πρόσφατα'
sleep 1
adb exec-out screencap -p > emulator/favourites.png
adb shell input keyevent BACK

# The θέσεις have a page of their own over the panel. What is chosen there plays, and the page opens again at it.
tap 'Ήχος Βαρύς[^"]*'
tap 'Θέσεις[^"]*'
wait_for 'Καταλήγουν σε[^"]*'
tap 'Στιχηραρικό[^"]*'
sleep 1
adb exec-out screencap -p > emulator/formulas.png
tap 'Από [^"]*φορές[^"]*'
wait_for 'Ήχος Βαρύς Από [^"]*'
tap 'Ήχος Βαρύς Από [^"]*'
wait_for 'Καταλήγουν σε[^"]*'
adb shell input keyevent BACK # closes the page; the panel is still under it
wait_for 'Διάβασε παρτιτούρα από φωτογραφία'

# The scales are there to practise, with their intervals.
tap 'Κλίμακες και χρόες'
tap 'Διατονική[^"]*'
wait_for 'Διατονική Νη 12 Πα 10 Βου 8'

# The app asks for the microphone only when the user wants to be heard, and then leaves room for the answer.
granted() { adb shell dumpsys package "$app" | grep -q 'RECORD_AUDIO: granted=true'; }
if granted; then echo 'The microphone was open before it was asked for' >&2; exit 1; fi
tap 'Φωνή και εξάσκηση[^"]*'
wait_for 'Παραλλαγή'
bring 'Άκου τη φωνή μου[^"]*'
adb exec-out screencap -p > emulator/listen.png
tap 'Άκου τη φωνή μου[^"]*'
tap 'While using the app'
wait_for 'Άκου τη φωνή μου'
granted || { echo 'Android did not give the microphone' >&2; exit 1; }
adb shell input keyevent BACK
tap 'Αναπαραγωγή'
wait_for 'text="Εσείς: '
adb exec-out screencap -p > emulator/answer.png
tap 'Παύση'

# Reading a printed page asks for a photo, and leaving that without one changes nothing.
tap 'Διατονική[^"]*'
tap 'Α΄' # a long list; the button under it stays in sight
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

# The camera needs much memory, so Android may close the app under it. The photo is read all the same.
camera=com.android.camera2
adb shell pm grant "$camera" android.permission.ACCESS_FINE_LOCATION || true # or it asks for this the first time
tap 'Διατονική[^"]*'
tap 'Διάβασε παρτιτούρα από φωτογραφία'
tap 'Camera'
for _ in $(seq 30); do if adb shell dumpsys activity activities | grep -q "topResumedActivity.*$camera"; then break; fi; sleep 1; done
sleep 5
adb exec-out screencap -p > emulator/camera.png
adb shell am kill "$app"
if adb shell pidof "$app"; then echo 'Android did not close the app' >&2; exit 1; fi
adb shell input keyevent CAMERA
tap 'content-desc="Done"'
wait_for 'Δεν βρέθηκαν νεύματα' # it shows a room, not a score
adb exec-out screencap -p > emulator/late-photo.png
adb shell input keyevent BACK
wait_for 'Αναπαραγωγή'

# A newer version replaces this one and keeps what the user chose.
adb shell appops set "$app" REQUEST_INSTALL_PACKAGES allow # Android asks the user for this the first time
adb shell am start -W -n "$app/.MainActivity"
tap 'Ρυθμίσεις[^"]*'
wait_for 'Εμφάνιση'
wait_for 'Υπάρχει η έκδοση 0,2\|Υπάρχει η έκδοση 0.2'
bring 'Λήψη και εγκατάσταση'
cp emulator/screen.xml emulator/update.xml
adb exec-out screencap -p > emulator/update.png
tap 'Λήψη και εγκατάσταση'
wait_for 'text="Update"'
adb exec-out screencap -p > emulator/install.png
tap 'Update'
# Android redraws its last dialog while it appears, so a tap on "Open" can land on "Done". Either is fine this way.
tap 'Done'
for _ in $(seq 20); do adb shell dumpsys activity activities | grep -q 'topResumedActivity.*InstallSuccess' || break; sleep 1; done
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Διατονική Νη 12 Πα 10 Βου 8'
adb shell dumpsys package "$app" | grep -q 'versionCode=2 ' || { echo 'The update was not installed' >&2; exit 1; }

# Pictures to look at: sideways, with large system text, in the dark theme, and the icon as Android draws it.
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
sleep 5
adb exec-out screencap -p > emulator/sideways.png
adb shell settings put system user_rotation 0
adb shell settings put system font_scale 2.0
adb shell pm clear "$app" # back to the first hymn
adb shell am start -W -n "$app/.MainActivity"
wait_for 'Τοῦ λίθου σφραγισθέντος ὑπὸ τῶν Ἰουδαίων'
adb exec-out screencap -p > emulator/large-text.png
adb shell settings put system font_scale 1.0
sleep 3 # the size of the text starts the app anew
wait_for 'text="Play"'

# Day turns to night while a melody plays: the page takes the other colours, and the melody goes on.
page_is() { # dark or light: the edge of the page, halfway down, as the screen shows it
  local width red
  adb exec-out screencap > emulator/screen.raw
  width=$(od -An -tu4 -N4 emulator/screen.raw)
  red=$(od -An -tu1 -j$((16 + (1200 * width + 4) * 4)) -N1 emulator/screen.raw)
  rm emulator/screen.raw
  if [ "$red" -lt 128 ]; then [ "$1" = dark ]; else [ "$1" = light ]; fi || { echo "The page is not $1: $red" >&2; return 1; }
}
page_is light
tap 'Play'
wait_for 'text="Pause"'
adb shell cmd uimode night yes
sleep 4
wait_for 'text="Pause"' 1
adb exec-out screencap -p > emulator/dark.png
page_is dark
adb shell cmd uimode night no
sleep 4
page_is light

# The maker's link leaves the app for the phone's browser.
sleep 3
tap 'Settings[^"]*'
wait_for 'Appearance'
bring 'POLYTONIK'
adb exec-out screencap -p > emulator/about.png
tap 'POLYTONIK'
outside=
for _ in $(seq 20); do
  if ! adb shell dumpsys activity activities | grep 'topResumedActivity' | grep -q "$app"; then outside=1; break; fi
  sleep 1
done
[ "$outside" ] || { echo 'The link opened nothing' >&2; exit 1; }
wait_for 'package="com.android.chrome"' # on its first start it opens a second screen, which would cover the next one
# Not -W: while the browser is still opening for the first time, Android may never report that this screen is up.
adb shell am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d "package:$app"
wait_for 'Terirem'
adb exec-out screencap -p > emulator/icon.png
