// One feedback for the Voice lab: hide the names, ask one service once, check every line (docs/product/voice-lab/CONTRACT.md, sections 2 and 5).
// `ask` counts the request and keeps in `sent` what left and what came back; this file never makes a second copy of either. Nothing is logged or kept.
import { mayAsk, ServiceFault, type Env } from '../../_shared/review/services.ts';
import { checkAnswer } from '../../_shared/voice-lab/check.ts';
import { LAB, LAB_ERRORS, type Feedback, type FeedbackRequest, type LabError, type Result, type Sent } from '../../_shared/voice-lab/contract.ts';
import { mayUsePrompt, question } from '../prompt.ts';
import { ALL } from './list.ts';

type Fetch = typeof fetch;
/** The service gives up a little before the server does, so that "too slow" can still be told. */
const MS = LAB.serverMs.feedback - 3_000;
const isCode = (c: unknown): c is LabError => typeof c === 'string' && Object.hasOwn(LAB_ERRORS, c);

export async function runFeedback(request: FeedbackRequest, d: { env: Env; ask: Fetch; sent: Sent[]; signal: AbortSignal }): Promise<Result<Feedback>> {
  const engine = ALL.find(t => t.option.id === request.engine), start = Date.now(), no = (code: LabError, words?: string[]): Result<Feedback> => ({ ok: false, code, sent: d.sent, ...(words && { words }) });
  if (!engine) return no('INVALID'); if (!mayAsk(d.env, engine.option.service)) return no('NEEDS_KEY');
  const names = request.instruction === null ? [] : mayUsePrompt(request.instruction, request.inputs.names); if (names.length) return no('NAME_IN_PROMPT', names);
  const { ready, question: q } = question(request); if (!q) return no('NOTHING_TO_SEND');
  // services.ts turns whatever `ask` throws into "fault": the reason of our own count is kept here.
  let refused: LabError | null = null; const ask: Fetch = async (...a) => { try { return await d.ask(...a); } catch (e) { const code = (e as { code?: unknown } | null)?.code; if (isCode(code)) refused = code; throw e; } };
  let raw: unknown; try { raw = await engine.think(q, { env: d.env, ask, signal: d.signal, ms: MS }); } catch (e) {
    if (refused) return no(refused); if (d.signal.aborted || Date.now() - start >= MS - 50) return no('SLOW'); if (e instanceof ServiceFault && e.kind === 'full') return no('FULL');
    const last = d.sent[d.sent.length - 1]; return no(last?.status === 200 || (last?.status === 400 && last.raw.includes('json_validate_failed')) ? 'BAD_ANSWER' : 'PROVIDER');
  }
  const checked = checkAnswer(raw, ready); return checked ? { ok: true, engine: engine.option.id, ...checked, sent: d.sent, ms: Date.now() - start } : no('BAD_ANSWER');
}
