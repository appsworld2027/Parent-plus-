// By hand, never in CI: npx playwright test -c testing/voice-lab/hear-indic/hand.config.ts . Needs the recordings of testing/v6/ai-measure/voices.py and a connection to the maker of the model.
import lab from '../../../playwright.voice-lab.config';
const proxy = process.env.HTTPS_PROXY;
export default { ...lab, testDir: '.', testMatch: '*.hand.ts', outputDir: '../../../test-results/voice-lab-hand', timeout: 600_000, workers: 1, use: { ...lab.use, trace: 'off' as const, ...(proxy && { proxy: { server: proxy, bypass: '127.0.0.1,localhost' } }) } };
