// P361 F01: the app of main on the local services. A3_OUT and W7_SHOTS name the folder outside the repository.
import base from '../accept3/playwright.config'; export default { ...base, testDir: '.', testMatch: ['**/f-*.probe.ts'], timeout: 280_000 };
