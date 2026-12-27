// The script files behind the parts, in a browser. Expo's loader (expo/src/async-require) puts each into the page's head as a script and takes it out when it has come or failed; one that gets no answer at all stays there,
// and asking again returns the same waiting. Telling that script it has failed lets the loader forget it, and the next request is a new one. testing/v6/production.spec.ts holds this to the built app.
import { Platform } from 'react-native';
import type { Part } from './part';

const WEB = Platform.OS === 'web' && typeof document !== 'undefined';
const AFRESH_MS = 10_000;
const afresh = (file: string) => { const stop = new AbortController(), timer = setTimeout(() => stop.abort(), AFRESH_MS); return fetch(file, { cache: 'reload', signal: stop.signal }).then(async r => { await r.arrayBuffer(); return r.ok; }).catch(() => false).finally(() => clearTimeout(timer)); };
/** What gives up the files that are on their way now. The browser itself would join a new request for the same address to the one that hangs, so each file is first fetched past its cache; the script then finds it there. */
export function filesOnTheirWay(): () => Promise<unknown> {
  const files = WEB ? [...document.head.querySelectorAll<HTMLScriptElement>('script[src*="/_expo/static/js/web/"]')] : [];
  return () => Promise.all(files.filter(f => f.isConnected).map(f => { f.dispatchEvent(new Event('error')); return afresh(f.src); }));
}
/** Asks for a part again, for good. An answer "not there" may have been kept by the browser as long as the file itself would be (vercel.json), so each file that fails is asked for afresh, once. */
export async function insist(from: Part, asked = new Set<string>()): Promise<unknown> {
  try { return await (asked.size ? from.load() : from.renew()); } catch (error) {
    const file = (error as { request?: unknown } | null)?.request;
    if (!WEB || typeof file !== 'string' || asked.has(file) || !(await afresh(file))) throw error;
    return insist(from, asked.add(file));
  }
}
