// The worker's side: takes messages, answers messages. Separate from worker.ts so that it runs in a test without a browser.
import { LAB_ERRORS, type LabError, type Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { hearAll, talking, type Needle } from './needle.ts';

export type ToWorker = { id: number } & ({ /** Has its program loaded? */ do: 'up' } | { do: 'load'; /** Checked by the page: the model, then the engine. */ files: Uint8Array[] } | { do: 'hear'; samples: Float32Array; language: string | null; keywords: string | null } | { do: 'live'; language: string | null; keywords: string | null } | { do: 'feed'; samples: Float32Array } | { do: 'finish' });
export type FromWorker = { id: number } & ({ is: 'words'; words: Word[]; settled: number; covered: number } | { is: 'done'; words: Word[]; ms: number } | { is: 'failed'; code: LabError });
/** An engine that takes its time and has no live words. */
export type Ears = { words(samples: Float32Array): Promise<Word[]> };
export type Tools = { /** Resolves when its program has loaded. */ up?(): Promise<unknown>; /** Starts the maker's engine with its checked files. */ open(files: Uint8Array[]): Promise<Needle | Ears> };

export function serve(post: (m: FromWorker) => void, tools: Tools): (m: ToWorker) => Promise<void> {
  let engine: Needle | Ears | null = null, talk: { id: number; is: ReturnType<typeof talking> } | null = null, planned = false; const failed = (id: number, code: LabError) => post({ id, is: 'failed', code });
  const step = () => { planned = false; if (!talk?.is.due()) return; const { id, is } = talk; try { post({ id, is: 'words', ...is.pass() }); plan(); } catch { talk = null; failed(id, 'NOT_HERE'); } };
  // Not at once: sound that came meanwhile is then heard in the same pass.
  const plan = () => { if (!planned && talk?.is.due()) { planned = true; setTimeout(step, 0); } };
  return async m => {
    const t = performance.now(), done = (words: Word[] = []) => post({ id: m.id, is: 'done', words, ms: Math.round(performance.now() - t) });
    try {
      if (m.do === 'up') { await tools.up?.(); return done(); }
      if (m.do === 'load') { engine ??= await tools.open(m.files); return done(); }
      if (!engine) return failed(m.id, 'NOT_HERE');
      if ('words' in engine) return m.do === 'hear' ? done(await engine.words(m.samples)) : failed(m.id, 'NOT_HERE');
      if (m.do === 'hear') return done(hearAll(engine, m.samples, m.language, m.keywords));
      if (m.do === 'live') { talk = { id: m.id, is: talking(engine, m.language, m.keywords) }; return; }
      if (m.do === 'feed') { if (talk?.id === m.id) { talk.is.add(m.samples); plan(); } return; }
      if (talk?.id === m.id) { const { is } = talk; talk = null; done(is.end()); }
    } catch (e) { failed(m.id, e instanceof Error && e.message in LAB_ERRORS ? (e.message as LabError) : 'NOT_HERE'); }
  };
}
