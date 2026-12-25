// The word of a text that the server took for another child's name (QA-DEF-14910). Its refusal never says it. The app's own rule comes first; where that finds nothing to refuse, a word it took for the
// child's own name (a last name two children share, written differently for the other) is looked for once more as the other children's. The child's own words are left out of that second look: the real word
// may be a child this phone does not know yet, and then no word is better than the wrong one (QA-DEF-14961).
import { childNamesOf, mayNameAChild, namesIn } from '../../shared/childNames';
import { namesInNote } from '../../voice/service';

export function refusedWord(text: string, student: string, kids: { id: string; name: string; left?: boolean }[]): string | undefined {
  const by = namesInNote({ studentId: student, scope: 'student', text }, kids); if (by.word) return by.word;
  const own = (kids.find(k => k.id === student)?.name ?? '').trim().split(/\s+/).filter(Boolean), typed = new Set(own.map(w => w.toLowerCase()));
  const rest = text.replace(/[\p{L}\p{M}]+/gu, w => (typed.has(w.toLowerCase()) || (own[0] && mayNameAChild(w, [own[0]])) ? ' ' : w));
  return namesIn(rest, childNamesOf(kids.filter(k => k.id !== student))).word;
}
