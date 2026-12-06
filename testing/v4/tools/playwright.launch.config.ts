import base from '../../../playwright.config';
// Launch-only browser specs (launch: re-enable, DEBT-21). Not part of `npm run test:e2e`; run `npm run check:v4-launch` and move the files back at launch.
export default { ...base, testDir: '../../..', testMatch: ['testing/v4/launch/**/*.spec.ts'] };
