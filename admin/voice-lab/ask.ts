// Lab.ask: the only way from the page to the server function voice-lab. Every failure comes back as one word of LAB_ERRORS (CONTRACT.md section 4).
import { LAB, LAB_ERRORS, LAB_PATH, SERVICES, type Answers, type Do, type LabError, type Left, type Requests, type Result } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Session } from './session.ts';

const isLeft = (l: unknown): l is Left => !!l && typeof l === 'object' && SERVICES.every(s => typeof (l as Left)[s] === 'number');
const byStatus = (status: number): LabError => (status === 401 ? 'SIGN_IN' : status === 504 || status === 546 ? 'SLOW' : 'PROVIDER');

export function createAsk(d: { session: Session; url: string; key: string; fetch: typeof fetch; online: () => boolean; left: (l: Left) => void }) {
  return async function ask<K extends Do>(what: K, body: Requests[K], signal?: AbortSignal): Promise<Result<Answers[K]>> {
    const no = (code: LabError): Result<Answers[K]> => ({ ok: false, code });
    if (signal?.aborted) return no('STOPPED'); if (!d.online()) return no('OFFLINE');
    const t = await d.session.token(); if (!t.ok) return no(t.code); if (signal?.aborted) return no('STOPPED');
    // One clock for the whole answer, its text too: a service that begins to answer and then stops is slow as well.
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), what === 'transcribe' ? LAB.pageMs.transcribe : what === 'feedback' ? LAB.pageMs.feedback : LAB.pageMs.other), left = () => stop.abort(); signal?.addEventListener('abort', left);
    try {
      const form = body instanceof FormData, r = await d.fetch(d.url + LAB_PATH + what, { method: 'POST', signal: stop.signal, headers: { apikey: d.key, Authorization: `Bearer ${t.token}`, ...(!form && { 'Content-Type': 'application/json' }) }, body: form ? body : JSON.stringify(body) });
      let j: any = null; const text = await r.text(); try { j = JSON.parse(text); } catch { /* the gateway's own page: the status says enough */ }
      if (j && isLeft(j.left)) d.left(j.left); if (j?.ok === true && r.ok) return j;
      const known = j?.ok === false && typeof j.code === 'string' && Object.hasOwn(LAB_ERRORS, j.code), answer: Result<Answers[K]> = known ? j : no(byStatus(r.status));
      if (!answer.ok && answer.code === 'SIGN_IN') d.session.refused(t.token); return answer;
    } catch { return no(signal?.aborted ? 'STOPPED' : stop.signal.aborted ? 'SLOW' : 'OFFLINE'); } finally { clearTimeout(late); signal?.removeEventListener('abort', left); }
  };
}
