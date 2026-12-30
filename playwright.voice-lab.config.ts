import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { chromium, defineConfig, devices } from '@playwright/test';
import { microphoneFile } from './testing/voice-lab/support/sound';
// The Voice lab page in real Chromium: a pretend microphone that plays invented sound, a stand-in for every service (testing/voice-lab/support). Each test starts its own pair of servers, so nothing has to run before. `npm run test:voice-lab -- record` runs one file.
// A cloud machine brings a Chromium of its own at this place; where the one of this Playwright is installed, that one is used.
const HERE = '/opt/pw-browsers/chromium', browser = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ?? (!existsSync(chromium.executablePath()) && existsSync(HERE) ? HERE : undefined);
export default defineConfig({
  testDir: 'testing/voice-lab', testMatch: '**/*.spec.ts', outputDir: 'test-results/voice-lab', fullyParallel: true, workers: Math.max(2, availableParallelism() - 1), timeout: 60_000, forbidOnly: !!process.env.CI,
  use: { ...devices['Pixel 7'], viewport: { width: 390, height: 812 }, actionTimeout: 10_000, trace: 'retain-on-failure', permissions: ['microphone'],
    launchOptions: { ...(browser && { executablePath: browser }), args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${microphoneFile()}`] } },
});
