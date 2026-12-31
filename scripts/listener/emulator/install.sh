#!/usr/bin/env bash
# The emulator of the class listener's journeys: Android 17 with pages of 16 KB, as root (to read the app's own folder and count its packets), and a sound card whose sound is the emulator's microphone.
set -euo pipefail
cd "$(dirname "$0")/../../.."
IMAGE='system-images;android-37.0;google_apis_ps16k;x86_64'
sudo apt-get update -qq
sudo apt-get install -y -qq pulseaudio pulseaudio-utils ffmpeg espeak-ng libpulse0 >/dev/null
tools="$(mktemp -d)"
curl --fail --location --silent --show-error --retry 3 --connect-timeout 20 --max-time 180 https://dl.google.com/android/repository/commandlinetools-linux-14742923_latest.zip -o "$tools/tools.zip"
echo "48833c34b761c10cb20bcd16582129395d121b27  $tools/tools.zip" | sha1sum -c -
mkdir -p "$ANDROID_HOME/cmdline-tools"
unzip -q "$tools/tools.zip" -d "$tools"
rm -rf "$ANDROID_HOME/cmdline-tools/latest"
mv "$tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
manager="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
(yes 2>/dev/null || true) | "$manager" --licenses >/dev/null
"$manager" platform-tools emulator "$IMAGE" >/dev/null
mkdir -p "$ANDROID_AVD_HOME"
echo no | "$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager" create avd --force --name listener --package "$IMAGE" --device pixel_7
printf 'hw.audioInput=yes\nhw.ramSize=4096\nhw.keyboard=yes\ndisk.dataPartition.size=6G\n' >> "$ANDROID_AVD_HOME/listener.avd/config.ini"
