"""Class listener, track 1: what the built APK must and must not be. No APK passes unless all of it is read from the APK itself."""
import struct
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[3]
sys.path[:0] = [str(root / 'scripts/listener'), str(root / 'scripts')]
from build_support import verify_apk_architectures  # noqa: E402
from build_checks import PERMISSIONS, architectures_for, check_manifest, check_pages, check_rules, check_sound, manifest_facts, rules_file  # noqa: E402


def elf(align, machine=183):
    header = struct.pack('<16sHHIQQQIHHHHHH', b'\x7fELF\x02\x01\x01' + b'\0' * 9, 3, machine, 1, 0, 64, 0, 0, 64, 56, 2, 0, 0, 0)
    load = struct.pack('<IIQQQQQQ', 1, 5, 0, 0, 0, 1, 1, align)
    note = struct.pack('<IIQQQQQQ', 4, 4, 0, 0, 0, 1, 1, 4)
    return header + load + note


def apk(files, folder):
    path = Path(folder) / 'app.apk'
    with zipfile.ZipFile(path, 'w') as z:
        for name, data in files.items(): z.writestr(name, data)
    return path


TREE = '''
E: manifest (line=2)
  A: package="com.parentplus.coach.listener" (Raw: "com.parentplus.coach.listener")
{uses}
    E: application (line=40)
      A: http://schemas.android.com/apk/res/android:allowBackup(0x01010280)={backup}
      A: http://schemas.android.com/apk/res/android:dataExtractionRules(0x0101063e)=@0x7f120001
{more}
'''
USE = '    E: uses-permission (line=11)\n      A: http://schemas.android.com/apk/res/android:name(0x01010003)="{0}" (Raw: "{0}")'


def tree(names=None, backup='false', more=''):
    return TREE.format(uses='\n'.join(USE.format(n) for n in (names or sorted(PERMISSIONS))), backup=backup, more=more)


class Checks(unittest.TestCase):
    def test_accepts_what_the_order_asks(self):
        check_manifest(manifest_facts(tree()))

    def test_refuses_a_missing_and_an_extra_permission(self):
        with self.assertRaisesRegex(RuntimeError, 'missing.*RECORD_AUDIO'):
            check_manifest(manifest_facts(tree(PERMISSIONS - {'android.permission.RECORD_AUDIO'})))
        with self.assertRaisesRegex(RuntimeError, 'not asked for.*CAMERA'):
            check_manifest(manifest_facts(tree(PERMISSIONS | {'android.permission.CAMERA'})))

    def test_refuses_backup_and_debuggable_and_another_package(self):
        with self.assertRaisesRegex(RuntimeError, 'allowBackup'):
            check_manifest(manifest_facts(tree(backup='true')))
        with self.assertRaisesRegex(RuntimeError, 'debuggable'):
            check_manifest(manifest_facts(tree(more='      A: http://schemas.android.com/apk/res/android:debuggable(0x0101000f)=true')))
        with self.assertRaisesRegex(RuntimeError, 'package'):
            check_manifest(manifest_facts(tree().replace('coach.listener', 'coach')))

    def test_an_unreadable_manifest_is_no_pass(self):
        with self.assertRaises(RuntimeError): check_manifest(manifest_facts(''))

    def test_the_rules_in_the_apk_leave_out_everything_both_ways(self):
        def rules(ways=('cloud-backup', 'device-transfer'), places=('root', 'file', 'database', 'sharedpref', 'external'), more=''):
            return 'E: data-extraction-rules (line=2)\n' + ''.join(f'    E: {w} (line=3)\n' + ''.join(f'        E: exclude (line=4)\n          A: domain="{p}" (Raw: "{p}")\n          A: path="." (Raw: ".")\n' for p in places) for w in ways) + more
        check_rules(rules())
        with self.assertRaisesRegex(RuntimeError, 'device-transfer'): check_rules(rules(ways=('cloud-backup',)))
        with self.assertRaisesRegex(RuntimeError, 'file'): check_rules(rules(places=('root', 'database', 'sharedpref', 'external')))
        with self.assertRaisesRegex(RuntimeError, 'let something in'): check_rules(rules(more='        E: include (line=9)\n'))
        with self.assertRaises(RuntimeError): check_rules('')

    def test_finds_the_rules_the_manifest_points_to(self):
        table = '    resource 0x7f120001 xml/listener_no_backup\n      () (file) res/ke.xml type=XML\n'
        self.assertEqual(rules_file(manifest_facts(tree()), table), 'res/ke.xml')
        with self.assertRaisesRegex(RuntimeError, 'not in the APK'): rules_file(manifest_facts(tree()), table.replace('0x7f120001', '0x7f120002'))

    def test_the_sound_file_is_in_the_apk_only_when_asked_for(self):
        # As `dexdump` prints the recorder's BuildConfig from the APK.
        def dex(value, owner='Lexpo/modules/listenerrecorder/BuildConfig;'):
            def field(n, name, kind, v): return f"    #{n}              : (in {owner})\n      name          : '{name}'\n      type          : '{kind}'\n      access        : 0x0019 (PUBLIC STATIC FINAL)\n" + (f'      value         : {v}\n' if v else '')
            return field(1, 'DEBUG', 'Z', 'false') + field(3, 'TEST_SOUND', 'Z', value) + "  Instance fields   -\n    #0              : (in Lx/Other;)\n      name          : 'on'\n      type          : 'Z'\n      value         : true\n"
        check_sound(dex('false'), False)
        check_sound(dex('true'), True)
        with self.assertRaisesRegex(RuntimeError, 'sound file'): check_sound(dex('true'), False)
        with self.assertRaisesRegex(RuntimeError, 'sound file'): check_sound(dex('false'), True)
        for unread in ('', dex(''), dex('false', 'Lx/BuildConfig;'), dex('false') + dex('true')):
            for asked in (True, False):
                with self.assertRaisesRegex(RuntimeError, 'does not say'): check_sound(unread, asked)

    def test_pages_of_16_kb(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(check_pages(apk({'lib/arm64-v8a/a.so': elf(16384), 'lib/x86_64/a.so': elf(65536)}, d)), 2)
            with self.assertRaisesRegex(RuntimeError, 'lib/x86_64/b.so'):
                check_pages(apk({'lib/arm64-v8a/a.so': elf(16384), 'lib/x86_64/b.so': elf(4096)}, d))
            with self.assertRaisesRegex(RuntimeError, 'no native'): check_pages(apk({'x': b''}, d))

    def test_the_founders_apk_is_for_arm_phones_alone(self):
        self.assertEqual(architectures_for(sound=False), ('arm64-v8a',))
        self.assertEqual(architectures_for(sound=True), ('arm64-v8a', 'x86_64'))
        both = {'lib/arm64-v8a/a.so': elf(16384), 'lib/x86_64/a.so': elf(16384, 62)}
        with tempfile.TemporaryDirectory() as d:  # what a module puts in by itself is refused, whatever Gradle was told
            with self.assertRaisesRegex(RuntimeError, 'do not match'): verify_apk_architectures(apk(both, d), architectures_for(sound=False))
            self.assertEqual(verify_apk_architectures(apk({'lib/arm64-v8a/a.so': elf(16384)}, d), architectures_for(sound=False)), {'arm64-v8a': 1})
            self.assertEqual(verify_apk_architectures(apk(both, d), architectures_for(sound=True)), {'arm64-v8a': 1, 'x86_64': 1})
        build = (root / 'scripts/listener/build-android.py').read_text()
        for part in ('architectures = architectures_for(sound)\n', "gradle(':app:assembleRelease', architectures)", 'verify_apk_architectures(apk, architectures)'): self.assertIn(part, build)


if __name__ == '__main__': unittest.main()
