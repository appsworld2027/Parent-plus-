// The files the browser loads are those of the source, and no service address or key name is in them (VL-H-10, VL-H-05).
import { existsSync, readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { expect, it } from 'vitest';
import client from '../../config/public-client.json';
import { build } from '../../scripts/build-voice-lab.mjs';

it('built again, every file is byte for byte the committed one: run "npm run build:voice-lab" and commit when this fails', async () => {
  const files: Record<string, string> = await build(); expect(Object.keys(files)).toContain('page.js');
  for (const [name, text] of Object.entries(files)) { const at = `public/admin/voice/${name}`; expect(existsSync(at), at).toBe(true); expect(readFileSync(at, 'utf8') === text, `${at} is not what the source gives`).toBe(true); }
  const again: Record<string, string> = await build(); expect(again).toEqual(files);
});
it('holds our public address once, no service address, no key name, no path of this computer', async () => {
  const files: Record<string, string> = await build(); expect(files['page.js']).toContain(client.supabaseUrl);
  for (const [name, text] of Object.entries(files)) for (const no of ['api.groq.com', 'api.cloudflare.com', 'api.sarvam.ai', '_API_KEY', '_API_TOKEN', 'service_role', process.cwd()]) expect(text.includes(no), `${name}: ${no}`).toBe(false);
});
it('every file is a classic script: the worker loads the maker’s engine with importScripts, which a module may not', async () => {
  const files: Record<string, string> = await build(); expect(Object.keys(files)).toContain('worker.js'); for (const [name, text] of Object.entries(files)) { expect(() => new Script(text), name).not.toThrow(); expect(text.trimStart().startsWith('(function'), name).toBe(true); }
});
it('the page names its letters first and fits a phone', () => { expect(readFileSync('public/admin/voice.html', 'utf8')).toMatch(/<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">/); });
