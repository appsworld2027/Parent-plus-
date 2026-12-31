"""Reads from the built APK what the class listener promises (docs/product/class-listener/CONTRACT.md 1, 9)."""
import re
import struct
import zipfile

PACKAGE = 'com.parentplus.coach.listener'
PERMISSIONS = {f'android.permission.{p}' for p in (
    'INTERNET', 'RECORD_AUDIO', 'POST_NOTIFICATIONS', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE', 'WAKE_LOCK')}
# Added by the Android libraries themselves; none of them opens anything of the owner of the phone.
HARMLESS = {'android.permission.ACCESS_NETWORK_STATE', 'android.permission.ACCESS_WIFI_STATE', 'android.permission.USE_BIOMETRIC',
            'android.permission.USE_FINGERPRINT', f'{PACKAGE}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'}


def architectures_for(sound):
    """The founder's APK is for phones (arm64) alone; the one with the test sound also runs on the emulator (x86_64)."""
    return ('arm64-v8a', 'x86_64') if sound else ('arm64-v8a',)


def manifest_facts(tree):
    """tree: `aapt2 dump xmltree --file AndroidManifest.xml`."""
    def value(name):
        found = re.search(rf'android:{name}\([^)]*\)=(\S+)', tree)
        return found and found[1]
    package = re.search(r'A: package="([^"]+)"', tree)
    # Each element's own block: from its line to the next element.
    blocks = [b for b in re.split(r'(?=^\s*E: )', tree, flags=re.MULTILINE) if re.match(r'\s*E: uses-permission', b)]
    names = [re.search(r'android:name\([^)]*\)="([^"]+)"', b) for b in blocks]
    if not all(names): raise RuntimeError('A permission in the APK has no readable name')
    return {'package': package and package[1], 'allowBackup': value('allowBackup'), 'debuggable': value('debuggable'), 'rules': value('dataExtractionRules'),
            'permissions': {n[1] for n in names}}


def check_manifest(facts):
    if facts['package'] != PACKAGE: raise RuntimeError(f"The package is {facts['package']}, not {PACKAGE}")
    missing, extra = PERMISSIONS - facts['permissions'], facts['permissions'] - PERMISSIONS - HARMLESS
    if missing: raise RuntimeError(f'Permissions missing in the APK: {sorted(missing)}')
    if extra: raise RuntimeError(f'Permissions in the APK that were not asked for: {sorted(extra)}')
    if facts['allowBackup'] != 'false' or not facts['rules']: raise RuntimeError('allowBackup is not off, or the rules against copies are missing')
    if facts['debuggable'] not in (None, 'false'): raise RuntimeError('The APK is debuggable')


def rules_file(facts, resources):
    """The file the manifest really points to; the build shortens names. resources: `aapt2 dump resources`."""
    found = re.search(rf"resource {re.escape((facts['rules'] or '').lstrip('@'))} xml/\S+\n\s+\(\) \(file\) (\S+)", resources)
    if not found: raise RuntimeError('The backup rules named in the manifest are not in the APK')
    return found[1]


def check_rules(tree):
    """tree: `aapt2 dump xmltree` of the rules file in the APK. Both ways leave out every place of the app, and nothing is let in."""
    if re.search(r'E: include', tree): raise RuntimeError('The backup rules let something in')
    for way in ('cloud-backup', 'device-transfer'):
        part = re.split(rf'E: {way}\b', tree)[1:]
        part = re.split(r'E: (?:cloud-backup|device-transfer)\b', part[0])[0] if part else ''
        left_out = {d[1] for b in re.split(r'(?=E: )', part) if b.startswith('E: exclude') and re.search(r'path="\."', b) and (d := re.search(r'domain="(\w+)"', b))}
        missing = {'root', 'file', 'database', 'sharedpref', 'external'} - left_out
        if missing: raise RuntimeError(f'{way} does not leave out {sorted(missing)}')


def check_sound(classes, asked):
    """classes: `dexdump` of the APK. Only the APK for the emulator may take a sound file in place of the microphone; what the build was told is not enough, so it is read from the APK."""
    fields = [b for b in re.split(r'(?=^ +#\d+ +: \(in )', classes, flags=re.MULTILINE) if '(in Lexpo/modules/listenerrecorder/BuildConfig;)' in b and "'TEST_SOUND'" in b]
    said = [m[1] for b in fields if (m := re.search(r"name +: 'TEST_SOUND'\n +type +: 'Z'\n +access +: .*\n +value +: (true|false)$", b, re.MULTILINE))]
    if len(fields) != 1 or len(said) != 1: raise RuntimeError('The APK does not say whether it takes a sound file in place of the microphone')
    if (said[0] == 'true') != asked: raise RuntimeError(f"The APK {'takes' if said[0] == 'true' else 'does not take'} a sound file in place of the microphone; asked for was the other")


def check_pages(apk):
    """Every part of a native library that is loaded must start on a page of 16 KB (Android 15 and newer)."""
    count = 0
    with zipfile.ZipFile(apk) as z:
        for name in z.namelist():
            if not re.fullmatch(r'lib/[^/]+/[^/]+\.so', name): continue
            data = z.read(name)
            count += 1
            start, (size, number) = struct.unpack_from('<Q', data, 32)[0], struct.unpack_from('<HH', data, 54)
            for i in range(number):
                kind, align = struct.unpack_from('<I', data, start + i * size)[0], struct.unpack_from('<Q', data, start + i * size + 48)[0]
                if kind == 1 and align < 16384: raise RuntimeError(f'{name} is made for pages of {align} bytes, not 16 KB')
    if not count: raise RuntimeError('The APK has no native library')
    return count
