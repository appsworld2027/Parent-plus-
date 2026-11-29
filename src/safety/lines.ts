// Pure rules for the class safety card (slice A).
export type SafetyLine = { name: string; note: string };
// Pure: only children in this class who have a note, in roster order. Blank notes are ignored.
export function safetyLines(children: { id: string; name: string }[], notes: { student_id: string; note: string }[]): SafetyLine[] {
  const by = new Map(notes.map(n => [n.student_id, n.note.trim()]));
  return children.filter(ch => by.get(ch.id)).map(ch => ({ name: ch.name, note: by.get(ch.id)! }));
}
