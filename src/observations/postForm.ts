// Text rules for the V3 Post form. Snippets, skills, milestone and "try at home" live as plain lines inside the
// observation note, so they round-trip through the existing save, version and review path with no database change.
export const NOTE_MAX = 10_000;
export const SKILLS = ['Colour mixing', 'Fine motor', 'Focus', 'Sharing', 'Confidence', 'Following steps'];
export const SNIPPETS: Record<string, string> = { Effort: 'Kept trying today when', Confidence: 'Tried something new today:', 'Try at home': 'At home you could try' };

export function appendSnippet(note: string, key: string) {
  const text = SNIPPETS[key]; if (!text) return note;
  const next = note.trim() ? `${note.replace(/\s+$/, '')} ${text}` : text;
  return next.length > NOTE_MAX ? note : next;
}
export function readLine(note: string, label: string) {
  const prefix = `${label}: `; const line = note.split('\n').find(row => row.startsWith(prefix));
  return line ? line.slice(prefix.length) : '';
}
export function setLine(note: string, label: string, value: string) {
  const prefix = `${label}: `, clean = value.replace(/\s*\n\s*/g, ' ').trim();
  const rows = note === '' ? [] : note.split('\n'), index = rows.findIndex(row => row.startsWith(prefix));
  if (!clean) { if (index < 0) return note; rows.splice(index, 1); return rows.join('\n'); }
  const line = prefix + clean;
  if (index >= 0) rows[index] = line; else rows.push(line);
  const next = rows.join('\n'); return next.length > NOTE_MAX ? note : next;
}
export const readSkills = (note: string) => readLine(note, 'Skills').split(', ').filter(Boolean);
export function toggleSkill(note: string, skill: string) {
  const current = readSkills(note);
  return setLine(note, 'Skills', (current.includes(skill) ? current.filter(x => x !== skill) : [...current, skill]).join(', '));
}
