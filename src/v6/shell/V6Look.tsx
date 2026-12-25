// Gives every screen the coach's look and the founders' newest wording. Nothing here can blank a screen: each failure keeps what is already shown (V6-R-45).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { createLibrary, refreshRelease, savedRelease, type CoachLook, type Release, type ReleaseReader } from '../../library';
import { connectCourses } from '../../curriculum';
import { drawnSubject, v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { coachV6 } from '../../ui/v6/flag';
import { LookProvider, NOBODY, nextChoice, type LookCoach } from '../../ui/v6/look';
import { lanes } from './registry';
import type { CoachIdentity } from './lane';

const KEY = 'parentplus.wording.v1';
const store = { get: () => deviceStorage.getItem(KEY), set: (value: string) => deviceStorage.setItem(KEY, value) };
const reader: ReleaseReader = {
  newestVersion: async () => { const r = await supabase!.from('library_release').select('version').order('version', { ascending: false }).limit(1).maybeSingle(); if (r.error) throw r.error; return (r.data as { version: number } | null)?.version ?? null; },
  read: async version => { const r = await supabase!.from('library_release').select('version,copy').eq('version', version).maybeSingle(); if (r.error) throw r.error; return r.data; },
};
if (supabase) connectCourses(supabase as never, deviceStorage); // courses: the newest published copy, else the shipped one (06-CONTENT-LIBRARY.md section 9)
export function coachFrom(who: CoachIdentity): LookCoach {
  const subject = who.subjects[0] ?? 'general' /* not known: the neutral course, never another subject's lessons */, home = v6Home(who.subjects), lib = createLibrary({ subject: home, subjectName: '' });
  return { name: who.name, ...(who.called && { called: who.called }), subject, subjects: who.subjects.length ? who.subjects : [subject], home, gender: who.gender, specialisation: who.specialisation, subjectName: v6SubjectLabel(subject) ?? lib.text(drawnSubject(subject) ? `shell.subject-${home}` : 'shell.subject-any') };
}
export function V6Look({ children }: React.PropsWithChildren) { return coachV6() ? <Loaded>{children}</Loaded> : <>{children}</>; }
function Loaded({ children }: React.PropsWithChildren) {
  const auth = useAuth(), user = auth.session?.user.id, academy = auth.academy?.id, [release, setRelease] = useState<Release | null>(null);
  const [mine, setMine] = useState<{ user: string; coach: LookCoach; saved: CoachLook }>();
  const newest = useRef<Release | null>(null);
  const tapped = useRef<{ user: string; look: CoachLook }>(undefined); // choices of this visit: a saved look that arrives late never undoes them
  useEffect(() => {
    let live = true;
    const keep = (next: Release | null) => { newest.current = next; if (live) setRelease(next); };
    const look = async () => { if (supabase) keep(await refreshRelease(reader, store, newest.current)); };
    void savedRelease(store).then(saved => { if (saved) keep(saved); return look(); }).catch(() => undefined);
    const seen = AppState.addEventListener('change', s => { if (s === 'active') void look().catch(() => undefined); });
    return () => { live = false; seen.remove(); };
  }, []);
  useEffect(() => {
    if (!user) { setMine(undefined); return; }
    let live = true;
    void lanes.look.lookStore?.load(user).then(r => { if (live) setMine({ user, coach: coachFrom(r.coach), saved: tapped.current?.user === user ? nextChoice(r.saved, tapped.current.look) : r.saved }); }).catch(() => undefined);
    return () => { live = false; };
  }, [user, academy]); // again when setup is finished: a new coach signs in before the profile exists
  const own = mine?.user === user ? mine : undefined, saved = useMemo(() => own?.saved ?? {}, [own]);
  const change = useCallback((next: CoachLook) => {
    if (!user) return;
    tapped.current = { user, look: nextChoice(tapped.current?.user === user ? tapped.current.look : {}, next) };
    setMine(now => {
      const after = nextChoice(now?.user === user ? now.saved : {}, next);
      return { user, coach: now?.user === user ? now.coach : NOBODY, saved: after };
    });
    void lanes.look.lookStore?.save(user, nextChoice(saved, next)).catch(() => undefined);
  }, [user, saved]);
  return <LookProvider coach={own?.coach ?? NOBODY} saved={saved} release={release} change={change}>{children}</LookProvider>;
}
