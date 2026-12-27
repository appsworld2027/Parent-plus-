// Step 1 shown again from step 2 (QA-DEF-13564): what the coach saved, to be put right. The screen is V6-SCR-03 itself (src/onboarding/SetupV6.tsx);
// reading and saving are those of the invited coach's profile, which keep everything this screen does not show.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { firstNameFor } from '../../onboarding/academyNaming';
import { isPractice } from '../../auth/googleAuth';
import { toggleExpertise } from '../../onboarding/role';
import type { SetupErrors, SetupValues, Touch } from '../../onboarding/SetupSteps';
import { SetupV6 } from '../../onboarding/SetupV6';
import { V6_MAIN_SUBJECTS } from '../../onboarding/v6Subjects';
import { validateProfileStep } from '../../onboarding/wizard';
import { useFeedback } from '../../ui/ActionFeedback';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { supabaseProfileStore as store } from '../invited/profileStore';
import { Page } from '../shell/Frame';
import { useUnsaved } from '../shell/context';

const same = (a: SetupValues, b: SetupValues) => a.owner === b.owner && a.callName === b.callName && a.gender === b.gender && a.expertise.join() === b.expertise.join();
/** `onDone(true)`: something was saved. */
export function ProfileAgain({ onDone }: { onDone: (saved: boolean) => void }) {
  const auth = useAuth(), { t } = useLook(), { show } = useFeedback(), lock = useRef(false);
  const [first, setFirst] = useState<SetupValues | 'failed' | null>(null), [v, setV] = useState<SetupValues | null>(null), [other, setOther] = useState(false);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set()), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [leaving, setLeaving] = useState(false);
  const load = useCallback(() => {
    setFirst(null);
    store.load().then(found => {
      if (!found) { setFirst('failed'); return; } // never an empty form over a profile that could not be read
      const { hiddenOther, ...known } = found, got: SetupValues = { role: 'teacher', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: 'IN', phone: '', academy: '', finish: '', ...known };
      if (got.callName === firstNameFor(got.owner)) got.callName = ''; // the first setup filled it from the name, so it follows a corrected name; one the coach chose stays
      setOther(!!hiddenOther); setFirst(got); setV(got);
    }).catch(() => setFirst('failed'));
  }, []);
  useEffect(load, [load]);
  const changed = !!v && !!first && first !== 'failed' && !same(first, v);
  useUnsaved(changed && !busy);
  const ask = <Ask visible={leaving} title={t('b_profile.leave-title')} message={t(isPractice(auth.session) ? 'auth.practice-message' : 'b_profile.leave-message')} yes={t('b_profile.leave-stay')} no={t('b_profile.leave-sign-out')}
    onYes={() => setLeaving(false)} onClose={() => setLeaving(false)} onNo={() => { setLeaving(false); void auth.logout({ keepDrafts: true }); }} />;
  if (!v || !first || first === 'failed') return <><Page title={t('common.your-profile')} onBack={() => onDone(false)}>{first === 'failed' ? <ErrorCard onRetry={load} /> : <Loading />}</Page>{ask}</>;
  // An earlier "Other" is a subject too, though this screen cannot show it: the store keeps it.
  const onlyOther = other && !v.expertise.length, valid = validateProfileStep(onlyOther ? { ...v, expertise: [V6_MAIN_SUBJECTS[0]] } : v, t), errors: SetupErrors = problem ? { name: problem } : {};
  if (!valid.ok) for (const k of ['name', 'expertise'] as const) if (touched.has(k) && valid.errors[k]) errors[k] = valid.errors[k];
  const touch: Touch = f => setTouched(now => (now.has(f) ? now : new Set(now).add(f)));
  async function next() {
    if (lock.current) return; if (!changed) { onDone(false); return; }
    setTouched(new Set(['name', 'expertise'])); if (!valid.ok) return;
    lock.current = true; setBusy(true); const ok = await store.save(onlyOther ? { ...valid.value, expertise: [] } : valid.value).catch(() => false); lock.current = false; setBusy(false);
    if (ok) onDone(true); else setProblem(t('a_invite.not-saved'));
  }
  return <><SetupV6 step="profile" noToast v={v} errors={errors} touch={touch} busy={busy} suggestions={[]} set={patch => { setProblem(''); setV(now => now && { ...now, ...patch }); }}
    onPickSubject={code => { const r = toggleExpertise(v.expertise, code, v.role); if (r.refused) return false;
      if (other && r.next.length === 3 && v.expertise.length === 2) show({ kind: 'info', title: '', message: t('a_profile.other-replaced'), source: 'v6-profile' });
      setProblem(''); setV({ ...v, expertise: r.next }); return true; }}
    link={{ client: null as never, initialToken: null, linkedName: null, onLinked: () => undefined }} onBack={() => { if (!busy) setLeaving(true); }} onNext={() => { void next(); }} />{ask}</>;
}
