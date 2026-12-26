// "Coach type", a Settings row V6 does not draw and its rule V6-R-36 asks for: what the app worked out, and an owner's correction.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { appRole } from '../../auth/role';
import { saveDeclaredCoachType } from '../../persona';
import { Btn, Chip } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Chips, ListRow, Quiet } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';
import { guessFor } from '../coachType';
import { KIND_WORDS, choicesFor, loadKind, toStore, type CoachKind } from './kind';
import { useRead } from './notifRead';

export function CoachTypeRow() {
  const { t } = useLook(), { academy, session } = useAuth(), role = appRole(academy), user = session?.user.id ?? '';
  const load = () => loadKind(user, academy?.id ?? '', role, supabase as unknown as Parameters<typeof loadKind>[3], guessFor(user, academy?.id ?? ''));
  const read = useRead(`${user}-${academy?.id ?? ''}-${role}`, load, 'kind');
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), lock = useRef(false), now = read.value;
  if (!academy) return null;
  const close = () => { if (!busy) setOpen(false); };
  const choose = async (kind: CoachKind) => {
    if (lock.current || !now) return;
    if (kind === now.kind && (now.corrected || !toStore(kind))) { setOpen(false); return; } // nothing new to keep
    lock.current = true; setBusy(true); setFailed(false);
    const r = await saveDeclaredCoachType(supabase!, toStore(kind));
    // An answer that got lost says nothing about the save: what is there now does (QA-DEF-14422).
    const there = r.ok ? null : await load().catch(() => null), ok = r.ok || (!!there && (toStore(kind) ? there.corrected && there.kind === kind : !there.corrected));
    lock.current = false; setBusy(false); setFailed(!ok); if (ok) setOpen(false); read.reload();
  };
  return <View testID="v6-coach-type"><ListRow plain={now ? t('settings.coach-type-is', { type: t(KIND_WORDS[now.kind]) }) : t('settings.coach-type')} sub={read.failed ? t('settings.not-read') : undefined} onPress={role === 'Owner' || read.failed ? () => { if (now) { setFailed(false); setOpen(true); } else read.reload(); } : undefined} />
    <Sheet visible={open} title={t('settings.coach-type')} onClose={close}><Quiet style={{ marginTop: 6, marginBottom: 12 }}>{t('settings.coach-type-note')}</Quiet>
      <Chips style={{ marginBottom: 12 }}>{choicesFor(now?.worked ?? 'independent').map(k => <Chip key={k} role="radio" title={t(KIND_WORDS[k])} on={now?.kind === k} onPress={() => { void choose(k); }} />)}</Chips>
      <Btn kind="ghost" title={t('settings.found-not-now')} disabled={busy} onPress={close} />
      {failed && <Quiet style={{ marginTop: 8 }}>{t('settings.found-failed')}</Quiet>}</Sheet></View>;
}
