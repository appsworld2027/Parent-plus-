// The form that `transcribe` takes, as the bytes that go out. React Native makes no Blob of bytes, and Expo's fetch takes no part with a file address,
// but both send a Uint8Array as it is (tests/class-listener/gate/bytes.test.ts runs their own code on this).
import { TRANSCRIBE_FORM } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Language } from '../core/types';

export type Bytes = { type: string; bytes: Uint8Array };
const ascii = (t: string) => Uint8Array.from(t, c => c.charCodeAt(0));
export function soundForm(engine: string, language: Language, wav: Uint8Array): Bytes {
  const line = `----ClassListener${Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join('')}`, head = (name: string, more = '') => `--${line}\r\nContent-Disposition: form-data; name="${name}"${more}\r\n`;
  const before = ascii(`${head(TRANSCRIBE_FORM.engine)}\r\n${engine}\r\n${head(TRANSCRIBE_FORM.language)}\r\n${language}\r\n${head(TRANSCRIBE_FORM.sound, '; filename="sound.wav"')}Content-Type: audio/wav\r\n\r\n`), after = ascii(`\r\n--${line}--\r\n`);
  const bytes = new Uint8Array(before.length + wav.length + after.length); bytes.set(before); bytes.set(wav, before.length); bytes.set(after, before.length + wav.length);
  return { type: `multipart/form-data; boundary=${line}`, bytes };
}
