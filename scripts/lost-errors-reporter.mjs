// Vitest's JSON report does not hold an error that no test caught (a late timer, a lost promise); the run only ends with 1. This writes such errors down for scripts/test-report.mjs.
import { writeFileSync } from 'node:fs';
export default class LostErrors {
  onTestRunEnd(_files, errors) {
    if (!process.env.REPORT_LOST_ERRORS || !errors?.length) return;
    const where = (e) => String(e.stack ?? '').split('\n').filter((l) => /^\s+at /.test(l) && !l.includes('node_modules') && !l.includes('node:')).slice(0, 3).join('\n');
    writeFileSync(process.env.REPORT_LOST_ERRORS, JSON.stringify(errors.slice(0, 20).map((e) => [`${e.name ?? 'Error'}: ${e.message}`, e.VITEST_TEST_PATH && `while ${e.VITEST_TEST_PATH} ran`, where(e)].filter(Boolean).join('\n'))));
  }
}
