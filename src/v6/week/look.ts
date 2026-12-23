// The coach's look and words for these screens: subject from their profile, words and colours from the library.
import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { createLibrary, loadThemeCopy, type Library, type ThemeCopy } from '../../library';
import { v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { classRows, timeLabel, type ClassRow } from './week';

const PICTURE_BASE = Platform.OS === 'web' ? '' : 'https://parent-plus-varcel.vercel.app';
export type Coach = { name: string; callName: string; gender: string; expertise: string[] };
export type Look = { lib: Library; subject: string; subjectName: string; main: string; accent: string; first: string; coachName: string };

export function useLook(coach: Coach): Look {
  const subject = v6Home(coach.expertise), lead = coach.expertise[0] ?? subject;
  const [copy, setCopy] = useState<ThemeCopy | undefined>();
  useEffect(() => { let live = true; void loadThemeCopy(subject).then(c => { if (live) setCopy(c); }); return () => { live = false; }; }, [subject]);
  return useMemo(() => {
    const plain = createLibrary({ subject, subjectName: subject });
    const subjectName = v6SubjectLabel(lead) ?? (['drawing', 'phonetics', 'gymnastics', 'football'].includes(subject) ? plain.text(`b_profile.${subject}` as never) : subject);
    const lib = createLibrary({ subject, subjectName, themeCopy: copy, pictureBase: PICTURE_BASE });
    const first = coach.name.trim().split(/\s+/)[0] ?? '';
    return { lib, subject, subjectName, main: lib.look.palette.main, accent: lib.look.palette.accent, first, coachName: coach.callName || lib.text('profprev.coach-name', { name: first }) };
  }, [subject, lead, copy, coach.name, coach.callName]);
}
export const dayText = (lib: Library, day: string) => lib.text(`classes.${day.toLowerCase()}` as never);
export const rowText = (lib: Library, r: ClassRow) => `${r.days.map(d => dayText(lib, d)).join(' · ')} · ${timeLabel(r.start)}`;
export { classRows };
