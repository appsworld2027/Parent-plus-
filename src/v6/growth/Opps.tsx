// V6-SCR-44, route `opps`: three small steps. A tap keeps the idea with the coach's saved ideas (coach_saved_items, only their own); "Saved" is said only when it was.
import React, { useRef } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { localParts } from '../../classes/model';
import { saveIdeaState } from '../../teaching/savedItemsService';
import { useLook } from '../../ui/v6/look';
import { LinkCard, Quiet } from '../../ui/v6/parts';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';

const STEPS = [
  { id: 'growth.weekend-batch', head: 'opps.add-a-weekend-batch', line: 'opps.early-slots-fill-first' },
  { id: 'growth.skills-workshop', head: 'opps.run-a-short-skills-workshop', line: 'opps.2-to-4-weeks' },
  { id: 'growth.trial-session', head: 'opps.start-a-trial-session', line: 'opps.let-new-families-try-you' },
] as const;
export function Opps() {
  const { t } = useLook(), { toast } = useShell(), timezone = useAuth().academy?.timezone ?? 'Asia/Kolkata', busy = useRef(false);
  const keep = async (id: string) => {
    if (busy.current) return; busy.current = true;
    try { const r = supabase ? await saveIdeaState(supabase, id, 'saved', localParts(new Date().toISOString(), timezone).date) : { ok: false }; toast(r.ok ? t('opps.saved') : t('opps.not-saved')); } finally { busy.current = false; }
  };
  return <Page title={t('opps.expansion-opportunities')} sub={t('opps.small-steps-that-fit-your-week')}>
    {STEPS.map(s => <LinkCard key={s.id} title={t(s.head)} sub={t(s.line)} onPress={() => { void keep(s.id); }} />)}
    <Quiet style={{ marginTop: 11 }}>{t('opps.suggestions-never-promises')}</Quiet>
  </Page>;
}
