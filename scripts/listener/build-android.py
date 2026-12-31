"""Builds the class listener (listener/) into one APK, for phones (arm64) alone or with LISTENER_TEST_SOUND=true for the emulator too (x86_64), and checks it from the APK itself.

Needs the Android SDK of scripts/install-android-sdk.py. Signed for development only, always with the same key of the template, so a newer build installs over an older one.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / 'scripts'))
from build_support import sanitize_build_line, verify_apk_architectures  # noqa: E402
from build_checks import PACKAGE, architectures_for, check_manifest, check_pages, check_rules, check_sound, manifest_facts, rules_file  # noqa: E402

app, output = root / 'listener', root / 'artifacts'
sdk = Path(os.environ['ANDROID_HOME'])
sound = os.environ.get('LISTENER_TEST_SOUND') == 'true'  # only for the emulator's journeys: a sound file in place of the microphone
# What a module lists itself (hear, coach-voice) does not count: verify_apk_architectures reads the APK.
architectures = architectures_for(sound)
name = 'CoachPlus-ClassListener-EMULATOR-ONLY' if sound else 'CoachPlus-ClassListener'
revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
env = {**os.environ, 'NODE_ENV': 'production', 'EXPO_PUBLIC_APP_ENV': 'test', 'EXPO_NO_TELEMETRY': '1', 'EXPO_OFFLINE': '1', 'EXPO_NO_DOTENV': '1',
       'CMAKE_BUILD_PARALLEL_LEVEL': '2', 'EXPO_PUBLIC_BUILD_SHA': revision}
output.mkdir(exist_ok=True)


def fail(stage, tail, code=1):
    (output / 'listener-failure.json').write_text(json.dumps({'sourceSha': revision, 'stage': stage, 'tail': tail}, indent=2))
    raise SystemExit(code)


fetch = root / 'scripts/listener/fetch-native.mjs'  # P502: model and engine, by hash
if fetch.is_file(): subprocess.run(['node', str(fetch)], cwd=root, env=env, check=True)
else: print('scripts/listener/fetch-native.mjs is not there: built without model and engine.', flush=True)

subprocess.run(['npx', '--no-install', 'expo', 'prebuild', '--platform', 'android', '--no-install', '--clean'], cwd=app, env=env, check=True)
android = app / 'android'
wrapper = android / 'gradle/wrapper/gradle-wrapper.properties'
text = wrapper.read_text()
if 'gradle-9.4.1-bin.zip' not in text: fail('gradle', ['Another Gradle than the one whose checksum is known here.'])
text = re.sub(r'^distributionSha256Sum=.*\n?', '', text, flags=re.MULTILINE).replace('networkTimeout=10000', 'networkTimeout=60000')
wrapper.write_text(text + '\ndistributionSha256Sum=2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb\n')
(android / 'local.properties').write_text(f'sdk.dir={sdk}\n')
if java17 := env.get('PARENTPLUS_JAVA17', env.get('JAVA_HOME_17_X64')):
    with (android / 'gradle.properties').open('a') as f: f.write(f'\norg.gradle.java.installations.paths={java17}\nkotlin.compiler.execution.strategy=in-process\n')
options = ['--no-daemon', '--max-workers=4', '-Pandroid.enableMinifyInReleaseBuilds=false', '-Pandroid.enableShrinkResourcesInReleaseBuilds=false', '-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g']


def gradle(task, only):
    process = subprocess.Popen(['./gradlew', task, f'-PreactNativeArchitectures={",".join(only)}', *options], cwd=android, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    tail = []
    for line in process.stdout:
        print(line, end='', flush=True)
        tail = (tail + [sanitize_build_line(line)])[-120:]
    if process.wait(): fail(task, tail, process.returncode)


gradle(':app:assembleRelease', architectures)

apk, tools = android / 'app/build/outputs/apk/release/app-release.apk', sdk / 'build-tools/37.0.0'
try:
    subprocess.run([str(tools / 'apksigner'), 'verify', '--verbose', str(apk)], check=True)
    subprocess.run([str(tools / 'zipalign'), '-c', '-P', '16', '4', str(apk)], check=True)
    facts = manifest_facts(subprocess.check_output([str(tools / 'aapt2'), 'dump', 'xmltree', '--file', 'AndroidManifest.xml', str(apk)], text=True))
    check_manifest(facts)
    rules = rules_file(facts, subprocess.check_output([str(tools / 'aapt2'), 'dump', 'resources', str(apk)], text=True))
    check_rules(subprocess.check_output([str(tools / 'aapt2'), 'dump', 'xmltree', '--file', rules, str(apk)], text=True))
    classes = subprocess.check_output([str(tools / 'dexdump'), str(apk)], text=True, errors='replace')
    check_sound(classes, sound)
    libraries, aligned = verify_apk_architectures(apk, architectures), check_pages(apk)
except Exception as error:
    print(error, file=sys.stderr)
    fail('apk-check', [sanitize_build_line(str(error))])
target = output / f'{name}.apk'
shutil.copy2(apk, target)
with target.open('rb') as f: digest = hashlib.file_digest(f, 'sha256').hexdigest()
report = {'sourceSha': revision, 'package': PACKAGE, 'architectures': list(architectures), 'nativeLibraries': libraries, 'pagesOf16Kb': aligned, 'permissions': sorted(facts['permissions']),
          'backup': False, 'model': fetch.is_file(), 'testSound': sound, 'signing': 'development', 'bytes': target.stat().st_size, 'sha256': digest}
(output / 'listener-build.json').write_text(json.dumps(report, indent=2))
recorder = app / 'modules/recorder/android'
if (recorder / 'src/androidTest').is_dir():  # the recorder's test of the real codec, for the emulator only (journey "codec")
    gradle(':recorder:assembleDebugAndroidTest', ('x86_64',))
    shutil.copy2(recorder / 'build/outputs/apk/androidTest/debug/recorder-debug-androidTest.apk', output / 'CoachPlus-ClassListener-codec-test.apk')
print(json.dumps(report))
