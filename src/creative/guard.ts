// One guard over every string an asset may print (MODULE-CONTRACTS 5.2; AGENTS.md A8). The snapshot is already validated
// at publish; this is defence in depth: if any field names a learner or carries a contact detail, nothing is rendered.
import { looksLikeContact } from '../coachpage/page';
import type { AssetSnapshot } from './types';

const FIELDS: (keyof AssetSnapshot)[] = ['coachName', 'activity', 'area', 'ageGroup', 'about', 'timings', 'groupName', 'feeText'];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function namesLearner(text: string, tokens: string[]): boolean {
  const t = text.toLowerCase();
  return tokens.flatMap(full => [full.trim(), ...full.trim().split(/\s+/).filter(p => p.length >= 2)]).filter(Boolean)
    .some(n => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(n.toLowerCase())}($|[^\\p{L}\\p{N}])`, 'u').test(t));
}

// The first unsafe field, or null when every public field is safe to print.
export function unsafeField(snap: AssetSnapshot, learnerTokens: string[] = []): keyof AssetSnapshot | null {
  for (const f of FIELDS) {
    const v = snap[f];
    const texts = Array.isArray(v) ? v : typeof v === 'string' ? [v] : [];
    if (texts.some(t => looksLikeContact(t) || namesLearner(t, learnerTokens))) return f;
  }
  return null;
}

export const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
