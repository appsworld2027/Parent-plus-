// CONTRACT.md 13: an app without the recorder or the hearing linked in would build and then refuse everything; this stops it. Usage: node scripts/listener/build-linked.mjs apple|android
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

/** What is missing in the answer of Expo's autolinking. @param {string} answer */
export const unlinked = answer => {
  const linked = new Set(JSON.stringify(JSON.parse(answer).modules).match(/\bListener\w+Module\b/g) ?? []);
  return ['ListenerRecorderModule', 'ListenerHearModule'].filter(m => !linked.has(m));
};
if (process.argv[1] === import.meta.filename) {
  const root = join(import.meta.dirname, '../..'), platform = process.argv[2] ?? '';
  const missing = unlinked(execFileSync('node', [join(root, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'), 'resolve', '-p', platform, '--json'], { cwd: join(root, 'listener'), encoding: 'utf8' }));
  if (missing.length) { console.error(`Not linked into the ${platform} app: ${missing.join(', ')}`); process.exit(1); }
  console.log(`Recorder and hearing are linked into the ${platform} app.`);
}
