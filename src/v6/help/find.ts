// Help on "Your coaching page is ready" (V6.4 CHG-08): fixed questions from the content library, found by the prototype's own rules. Nothing is made up, and nothing the coach asks leaves the phone (V6-R-64).
export const GROUPS = [
  { id: 'profile', questions: ['profile-what', 'profile-how', 'profile-why'] },
  { id: 'whatsapp', questions: ['whatsapp-what', 'whatsapp-how', 'whatsapp-why'] },
  { id: 'qr', questions: ['qr-what', 'qr-how', 'qr-why'] },
  { id: 'setup', questions: ['setup-how', 'setup-change', 'setup-enquiries'] },
] as const;
export type Question = (typeof GROUPS)[number]['questions'][number];

/** The question of the library that fits what was asked, or null. */
export function helpFind(asked: string): Question | null {
  const s = asked.toLowerCase(); if (/enquir|inquir/.test(s)) return 'setup-enquiries';
  const kind = /why|purpose|benefit|need|what.*\bfor\b/.test(s) ? 'why' : /how|use|share|send|print|show/.test(s) ? 'how' : 'what';
  if (/whats\s?app/.test(s)) return `whatsapp-${kind}`;
  if (/\bqr\b|\bscan/.test(s)) return `qr-${kind}`;
  if (/avatar|theme|colou?r|font|(change|edit|update).*(profile|page|look)/.test(s)) return 'setup-change';
  if (/set\s?-?up|create.*(profile|page)/.test(s)) return 'setup-how';
  return /profile|\bpage\b|\blink\b/.test(s) ? `profile-${kind}` : null;
}
