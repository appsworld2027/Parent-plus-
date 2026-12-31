// The door class-summary behind the sign-in: look again, ask one service once, check every line (docs/product/class-listener/CONTRACT.md, decision 8).
// handler.ts has seen who asks and the form of the request; `way` counts before anything leaves. Nothing is stored or logged.
import type { LabService, Sent } from '../_shared/voice-lab/contract.ts';
import { CLASS, CLASS_CUT, tokensOf, type ClassAnswer, type ClassRequest } from '../_shared/voice-lab/class.ts';
import { checkClassLines } from '../_shared/voice-lab/class-check.ts';
import type { Env } from '../_shared/review/services.ts';
import { classQuestion, namesInClassPrompt } from './class-prompt.ts';
import { Refused, type Counted } from './counted.ts';
import type { Thinker } from './feedback/list.ts';

/** The complete lines of an answer that stops in the middle: `{"lines":[{…},{…},{"te`. */
export function completeLines(text: string): unknown[] {
  const start = /"lines"\s*:\s*\[/.exec(text), out: unknown[] = []; if (!start) return out;
  let depth = 0, from = 0, inside = false;
  for (let i = start.index + start[0].length; i < text.length; i++) {
    const c = text[i]; if (inside) { if (c === '\\') i++; else if (c === '"') inside = false; continue; }
    if (c === '"') inside = true; else if (c === '{') { if (!depth++) from = i; } else if (c === '}') { if (!--depth) try { out.push(JSON.parse(text.slice(from, i + 1))); } catch { return out; } } else if (c === ']' && !depth) break;
  }
  return out;
}
/** What a service had written when it ran out of room. Null: that is not what happened. Groq says it with an answer that ends on "length", or with a form that was not finished. */
function cutOff(last: Sent | undefined): unknown[] | null {
  type Said = { choices?: { finish_reason?: unknown; message?: { content?: unknown } }[]; result?: Said | null; error?: { code?: unknown; failed_generation?: unknown } }; let body: Said | null; try { body = JSON.parse(last?.raw ?? ''); } catch { return null; }
  const choice = (body?.result ?? body)?.choices?.[0], text = last?.status === 200 && choice?.finish_reason === 'length' ? choice.message?.content : last?.status === 400 && body?.error?.code === 'json_validate_failed' ? body.error.failed_generation ?? '' : null;
  return text === null || text === undefined ? null : completeLines(typeof text === 'string' ? text : '');
}

export async function runClass(r: ClassRequest, d: { env: Env; engine: Thinker; sent: Sent[]; signal: AbortSignal; ms: number; way(service: LabService): Counted }): Promise<Omit<ClassAnswer, 'ok'>> {
  // The size first: the search for names is slow on a text that is far too long.
  if (tokensOf((r.instruction ?? '') + r.passages.map(p => p.text).join('\n')) > CLASS.tokensIn) throw new Refused('INVALID');
  const { service } = d.engine.option, words = r.instruction === null ? [] : namesInClassPrompt(r.instruction); if (words.length) throw new Refused('NAME_IN_PROMPT', words);
  const { question: q, passages, about, dropped } = classQuestion(r); if (!q) throw new Refused('NOTHING_TO_SEND'); if (tokensOf(q.system + q.user + JSON.stringify(q.schema)) > CLASS.tokensIn) throw new Refused('INVALID');
  const way = d.way(service), began = Date.now(); let raw: unknown, cut = false;
  try { raw = await d.engine.think(q, { env: d.env, ask: way.ask, signal: d.signal, ms: d.ms }); }
  catch (e) { const lines = cutOff(d.sent[d.sent.length - 1]); if (!lines) throw e; if (!lines.length) throw new Refused('BAD_ANSWER'); raw = lines; cut = true; }
  const checked = checkClassLines(raw, passages, about); if (!checked) throw new Refused('BAD_ANSWER');
  return { engine: d.engine.option.id, lines: checked.lines, dropped: [...dropped, ...checked.dropped, ...(cut ? [{ text: '', why: CLASS_CUT }] : [])], sent: d.sent[d.sent.length - 1].body, ms: Date.now() - began, left: way.left![service] };
}
