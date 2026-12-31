// React Native refuses some ways of sending bytes. Here the real code of the installed Expo and React Native takes our body, and what it would hand to the phone is given to the real server function.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { transformWithOxc } from 'vite';
import { soundForm } from '../../../listener/gate/form';
import { lab, saysGroq, wav } from './support';

const piece = wav(180), form = soundForm('groq-whisper', 'hinglish', piece);
/** The file of the package as it is installed, its few imports given from here: outside a phone it cannot be loaded as a whole. */
async function real(file: string, strip: (code: string) => string, names: string[], given: Record<string, unknown>, ts: boolean): Promise<Record<string, any>> {
  const text = strip(readFileSync(`node_modules/${file}`, 'utf8')), { code } = ts ? await transformWithOxc(text, 'x.ts') : { code: text };
  return new Function(...Object.keys(given), `${code.replace(/^export default [^\n]*$/gm, '').replace(/^export \{[^}]*\};?$/gm, '').replace(/^export /gm, '')}\nreturn { ${names.join(', ')} };`)(...Object.values(given));
}
const accepted = async (bytes: Uint8Array) => {
  const server = lab({ answer: saysGroq }), r = await server.handler(new Request('https://x.test/voice-lab/transcribe', { method: 'POST', headers: { Authorization: 'Bearer founder', 'Content-Type': form.type }, body: bytes as BodyInit }));
  expect(await r.json()).toMatchObject({ ok: true, engine: 'groq-whisper' }); expect(server.caught).toHaveLength(1);
};

describe('three minutes of sound go out as they are', () => {
  it('through Expo’s fetch, the usual one of the app', async () => {
    const m = await real('expo/src/winter/fetch/RequestUtils.ts', c => c.replace(/^import .*$/gm, ''), ['normalizeBodyInitAsync'], { blobToArrayBufferAsync: () => { throw new Error('no blob'); }, convertFormDataAsync: () => { throw new Error('no form'); } }, true);
    const out = await m.normalizeBodyInitAsync(form.bytes); expect(out.body.length).toBe(form.bytes.length); expect(out.overriddenHeaders ?? out.defaultHeaders).toBeUndefined(); await accepted(out.body);
  });
  it('through React Native’s own request, if Expo’s is switched off', async () => {
    const plain = (c: string) => c.replace(/^import typeof .*$/gm, '').replace(/^const .*require\([^\n]*$/gm, '').replace(/export type RequestBody =[\s\S]*?;\n/, '').replace('(body: RequestBody): Object', '(body)');
    const m = await real('react-native/Libraries/Network/convertRequestBody.js', plain, ['convertRequestBody'], { Blob: class {}, FormData: class {}, binaryToBase64: (b: Uint8Array) => Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('base64') }, false);
    const out = m.convertRequestBody(form.bytes); expect(Object.keys(out)).toEqual(['base64']); await accepted(new Uint8Array(Buffer.from(out.base64, 'base64')));
  });
  it('the ways that a phone refuses are not used', () => { const code = readFileSync('listener/gate/form.ts', 'utf8') + readFileSync('listener/gate/gate.ts', 'utf8'); expect(code).not.toMatch(/new (?:Blob|File|FormData)\b/); });
});
