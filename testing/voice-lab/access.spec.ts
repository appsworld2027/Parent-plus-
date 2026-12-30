// What the page and its worker may reach (CONTRACT.md section 7). Not an admin and a session that ends: page.spec.ts.
import { test, expect } from './support/lab.ts';

test('VL-H-09 the worker’s file is sent with its own rule, and a worker under that rule reaches no address, our own neither', async ({ lab, page }) => {
  await lab.open(); const csp = async (path: string) => (await page.request.get(lab.server.page + path)).headers()['content-security-policy'];
  expect(await csp('/admin/voice/worker.js')).toContain("connect-src 'none'"); expect(await csp('/admin/voice.html')).toContain('https://huggingface.co'); expect(await csp('/admin/courses.html')).not.toContain('wasm-unsafe-eval');
  await page.route('**/admin/voice/worker.js', async r => r.fulfill({ headers: (await r.fetch()).headers(), body: `const tries = [${JSON.stringify(lab.server.page)} + '/admin/voice.html', ${JSON.stringify(lab.server.api)} + '/functions/v1/voice-lab/options', 'https://huggingface.co/x']; Promise.all(tries.map(u => fetch(u).then(() => 'reached', () => 'refused'))).then(a => postMessage(a));` }));
  const said = await page.evaluate(() => new Promise(done => { const w = new Worker('/admin/voice/worker.js'); w.onmessage = e => done(e.data); w.onerror = e => done(e.message); }));
  expect(said).toEqual(['refused', 'refused', 'refused']); lab.faults.length = 0; // made on purpose
});
