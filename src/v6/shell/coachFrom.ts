// Who the coach is, in the words and the look of V6.
import { createLibrary } from '../../library';
import { drawnSubject, v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import type { LookCoach } from '../../ui/v6/look';
import type { CoachIdentity } from './lane';

export function coachFrom(who: CoachIdentity): LookCoach {
  const subject = who.subjects[0] ?? 'general' /* not known: the neutral course, never another subject's lessons */, home = v6Home(who.subjects), lib = createLibrary({ subject: home, subjectName: '' });
  return { name: who.name, ...(who.called && { called: who.called }), subject, subjects: who.subjects.length ? who.subjects : [subject], home, gender: who.gender, specialisation: who.specialisation, subjectName: v6SubjectLabel(subject) ?? lib.text(drawnSubject(subject) ? `shell.subject-${home}` : 'shell.subject-any') };
}
