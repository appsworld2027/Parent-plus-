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
// Known limit: lines are found by label, so a free-text line that itself starts with "Skills: ", "Milestone: " or
// "Try at home: " is treated as that structured field (the form then edits it). The note is plain text by design.
export const STRUCTURED_LABELS = ['Skills', 'Milestone', 'Try at home'];
export const CAP_MESSAGE = `The note is at the ${NOTE_MAX.toLocaleString('en-US')} character limit. Shorten it to add more.`;
// While editing the raw text is kept (a trailing space must survive the keystroke); finalizeNote trims on save.
export function setLine(note: string, label: string, value: string) {
  const prefix = `${label}: `, clean = value.replace(/\s*\n\s*/g, ' ').replace(/^\s+/, '');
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
// Serialise for saving: trim the structured lines and drop the ones left empty.
export function finalizeNote(note: string) {
  const rows: string[] = [];
  for (const row of note.split('\n')) {
    const label = STRUCTURED_LABELS.find(l => row.startsWith(`${l}: `));
    if (!label) { rows.push(row); continue; }
    const value = row.slice(label.length + 2).trim(); if (value) rows.push(`${label}: ${value}`);
  }
  return rows.join('\n');
}
