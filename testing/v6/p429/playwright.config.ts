import base from '../../../playwright.v6.config';
export default { ...base, testDir: '.', testMatch: ['**/*.app.ts'] };
