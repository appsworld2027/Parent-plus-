// The word of a text that the server took for another child's name (QA-DEF-14910). Its refusal never says it. The app's own rule comes first; where that finds nothing to refuse, a word it took for the
// child's own name (a last name two children share, written differently for the other) is looked for once more as the other children's.
import { childNamesOf, namesIn } from '../../shared/childNames';
import { namesInNote } from '../../voice/service';

export function refusedWord(text: string, student: string, kids: { id: string; name: string; left?: boolean }[]): string | undefined {
  const by = namesInNote({ studentId: student, scope: 'student', text }, kids); if (by.word) return by.word;
  return namesIn(text, childNamesOf(kids.filter(k => k.id !== student))).word;
}
