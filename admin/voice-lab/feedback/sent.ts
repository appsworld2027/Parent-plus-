// "See what was sent". Everything here is read out of the text that left our server (sent[].body) and of the answer as it came, never out of the page's own inputs (docs/product/voice-lab/CONTRACT.md, section 5).
type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);
const parsed = (t: string): unknown => { try { return JSON.parse(t); } catch { return undefined; } };

/** `settings` holds whatever has no place of its own, so nothing that was sent is left out. `inputs` null: the material is not in the form we know, and stands whole in `words`. */
export type Readable = { instruction: string; words: string; inputs: Fields | null; form: unknown; model: string; settings: Fields };
/** Null: not a request we know; then only the text itself is shown. */
export function readBody(body: string): Readable | null {
  const all = parsed(body); if (!isFields(all) || !Array.isArray(all.messages) || typeof all.model !== 'string') return null; const { model, messages, response_format: form, ...settings } = all;
  const system = messages.findIndex(m => isFields(m) && m.role === 'system' && typeof m.content === 'string'), user = messages.findIndex(m => isFields(m) && m.role === 'user' && typeof m.content === 'string'); if (system < 0 || user < 0) return null;
  const other = messages.flatMap((m: unknown, i): unknown[] => { if (i !== system && i !== user) return [m]; const { role: _role, content: _content, ...rest } = m as Fields; return Object.keys(rest).length ? [rest] : []; }); if (other.length) settings['more in messages'] = other;
  const said = (messages[user] as { content: string }).content, material = parsed(said), known = isFields(material) && typeof material.words === 'string'; const { words, ...inputs } = known ? material : { words: said };
  return { instruction: (messages[system] as { content: string }).content, words: String(words), inputs: known ? inputs : null, form: form ?? null, model, settings };
}
/** What the service wrote, out of the wrapping of its answer, in lines. Null: there is none. */
export function readAnswer(raw: string): string | null {
  const all = parsed(raw); if (!isFields(all)) return null; const inside = isFields(all.result) ? all.result : all, first = Array.isArray(inside.choices) ? inside.choices[0] : null, said = isFields(first) && isFields(first.message) ? first.message.content : inside.response;
  if (typeof said !== 'string') return said && typeof said === 'object' ? JSON.stringify(said, null, 2) : null; const form = parsed(said); return form && typeof form === 'object' ? JSON.stringify(form, null, 2) : said || null;
}
