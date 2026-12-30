// The worker's side: takes messages, answers messages. Separate from worker.ts so that it runs in a test without a browser.
import { LAB_ERRORS, type LabError, type Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { getModel, type Boxes, type Model } from './model.ts';
import { hearAll, talking, type Needle } from './needle.ts';

export type ToWorker = { id: number } & ({ do: 'load'; model: Model } | { do: 'hear'; samples: Float32Array; language: string | null; keywords: string | null } | { do: 'live'; language: string | null; keywords: string | null } | { do: 'feed'; samples: Float32Array } | { do: 'finish' });
export type FromWorker = { id: number } & ({ is: 'progress'; part: number } | { is: 'words'; words: Word[]; covered: number } | { is: 'done'; words: Word[]; ms: number } | { is: 'failed'; code: LabError });
export type Tools = { fetch: typeof fetch; boxes: Boxes | null; /** Starts the maker's engine with a checked model. */ open(model: Uint8Array): Promise<Needle> };

export function serve(post: (m: FromWorker) => void, tools: Tools): (m: ToWorker) => Promise<void> {
  let needle: Needle | null = null, talk: { id: number; is: ReturnType<typeof talking> } | null = null, planned = false; const failed = (id: number, code: LabError) => post({ id, is: 'failed', code });
  const step = () => { planned = false; if (!talk?.is.due()) return; const { id, is } = talk; try { post({ id, is: 'words', ...is.pass() }); plan(); } catch { talk = null; failed(id, 'NOT_HERE'); } };
  // Not at once: sound that came meanwhile is then heard in the same pass.
  const plan = () => { if (!planned && talk?.is.due()) { planned = true; setTimeout(step, 0); } };
  return async m => {
    const t = performance.now(), done = (words: Word[] = []) => post({ id: m.id, is: 'done', words, ms: Math.round(performance.now() - t) });
    try {
      if (m.do === 'load') {
        if (!needle) { const got = await getModel(m.model, { fetch: tools.fetch, boxes: tools.boxes, signal: new AbortController().signal, progress: part => post({ id: m.id, is: 'progress', part }) }); if (!got.ok) return failed(m.id, got.code); needle = await tools.open(got.bytes); }
        return done();
      }
      if (!needle) return failed(m.id, 'NOT_HERE');
      if (m.do === 'hear') return done(hearAll(needle, m.samples, m.language, m.keywords));
      if (m.do === 'live') { talk = { id: m.id, is: talking(needle, m.language, m.keywords) }; return; }
      if (m.do === 'feed') { if (talk?.id === m.id) { talk.is.add(m.samples); plan(); } return; }
      if (talk?.id === m.id) { const { is } = talk; talk = null; done(is.end()); }
    } catch (e) { failed(m.id, e instanceof Error && e.message in LAB_ERRORS ? (e.message as LabError) : 'NOT_HERE'); }
  };
}
