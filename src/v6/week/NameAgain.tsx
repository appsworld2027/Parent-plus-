// Step 2 shown again from step 3 (QA-DEF-13334): the academy exists by now, so Continue renames it and goes on to step 3. Back shows step 1 (QA-DEF-13564).
// The owner may change their own academy's row; nothing else here writes. The screen is V6-SCR-04 itself (src/onboarding/SetupV6.tsx).
import React, { useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { noteStepThree } from '../../onboarding/homeGate';
import { SetupV6 } from '../../onboarding/SetupV6';
import { validateAcademyStep } from '../../onboarding/wizard';
import { useFeedback } from '../../ui/ActionFeedback';
import { useOpening } from '../../ui/v6/back';
import { useLook } from '../../ui/v6/look';
import { useShell, useUnsaved } from '../shell/context';
import { ProfileAgain } from './ProfileAgain';

export function NameAgain({ academy, onBack }: { academy: string; onBack: () => void }) {
  const auth = useAuth(), { coach, t } = useLook(), { show, dismiss } = useFeedback();
  const before = auth.academy?.name ?? '';
  const [name, setName] = useState(before), [linked, setLinked] = useState<string | null>(null), [busy, setBusy] = useState(false), [touched, setTouched] = useState(false), [profile, setProfile] = useState(false);
  const shell = useShell(), joined = useRef(false); useOpening(busy); // a Back while the name is being saved waits for step 3, which shows step 2 (QA-DEF-13585)
  useUnsaved(name !== before && !busy && !profile); // QA-DEF-13505: a typed name is asked about, as every other typed field is
  /** On to step 3. After a rename, a join or a changed profile the academy is read again, and the app must open at this step, not on Today (QA-DEF-13504). */
  /* The old step 3 is not shown in between: a Back there would be lost when the app opens again (QA-DEF-13585). */
  const done = (again = joined.current) => { if (!again) onBack(); else { setBusy(true); noteStepThree(auth.session?.user.id ?? ''); auth.refreshAcademy(); } };
  const errors = validateAcademyStep({ owner: coach.name, academy: name }, false);
  async function next() {
    setTouched(true); if (errors.academy || busy) return;
    const value = name.replace(/\s+/g, ' ').trim();
    if (value === before) { done(); return; }
    setBusy(true); dismiss('v6-rename'); // an earlier refusal is no longer true (QA-DEF-13744)
    const r = await supabase!.from('academies').update({ name: value }).eq('id', academy);
    setBusy(false);
    if (r.error) { show({ kind: 'error', title: '', message: t('prep.not-saved'), source: 'v6-rename' }); return; }
    done(true);
  }
  if (profile) return <ProfileAgain onDone={saved => { if (saved) joined.current = true; setProfile(false); }} />;
  return <SetupV6 step="academy" busy={busy} noToast onBack={() => { if (!busy) shell.leave(() => { setName(before); setTouched(false); setProfile(true); }); }} onNext={() => { void next(); }} onPickSubject={() => true} suggestions={[]}
    v={{ role: 'teacher', owner: coach.name.trim() || before || '-' /* only hides step 2's own Name field, which this screen does not save */, callName: '', gender: '', expertise: [coach.home], otherSubject: '', iso: 'IN', phone: '', academy: name, finish: '' }}
    set={patch => { if (patch.academy !== undefined) setName(patch.academy); }} errors={touched ? errors : {}} touch={() => setTouched(true)}
    link={{ client: supabase as never, initialToken: null, linkedName: linked, onLinked: (to: string) => { joined.current = true; setLinked(to); }, onUnlinked: () => { joined.current = true; setLinked(null); } }} />;
}
