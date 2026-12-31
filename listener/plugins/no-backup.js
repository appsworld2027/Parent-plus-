// CONTRACT.md 9: no recording in a backup. allowBackup=false stops Google's backup; since Android 12 a copy from phone to phone goes on unless these rules refuse it.
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const none = ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref'].map(d => `    <exclude domain="${d}" path="."/>`).join('\n');
const RULES = `<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n${['cloud-backup', 'device-transfer'].map(w => `  <${w}>\n${none}\n  </${w}>`).join('\n')}\n</data-extraction-rules>\n`;

module.exports = config => withDangerousMod(withAndroidManifest(config, c => {
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  app.$['android:allowBackup'] = 'false'; app.$['android:dataExtractionRules'] = '@xml/listener_no_backup';
  return c;
}), ['android', c => {
  const dir = join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
  mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'listener_no_backup.xml'), RULES);
  return c;
}]);
module.exports.RULES = RULES;
