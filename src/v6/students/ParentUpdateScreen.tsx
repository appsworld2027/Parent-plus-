// V6-SCR-51, route `par_update`: the approved message as a parent reads it in Parent Plus. Only words that were sent are shown.
import React, { useEffect, useState } from 'react';
import type { AppTextKey } from '../../library';
import { drawnSubject } from '../../onboarding/v6Subjects';
import { useAuth } from '../../auth/AuthProvider';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Label, Paper, Quiet, Title } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import type { Params } from '../shell/nav';
import { seen, useReturned } from '../shell/seen';
import { sentWords } from './service';

export function ParentUpdateScreen({ params }: { params: Params }) {
  const { t, c, coach } = useLook(), academy = useAuth().academy?.id, [words, setWords] = useState<string | null | undefined>(undefined), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), returned = useReturned();
  useEffect(() => {
    let live = true; setFailed(false); if (!academy) { setWords(null); return; }
    seen.read(`sent ${academy} ${params.message ?? ''}`, () => sentWords(academy, params.message)).then(w => { if (live) setWords(w); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [academy, params.message, again, returned]);
  return <Page title={t('par_update.parent-plus')} sub={t('par_update.what-a-parent-sees')}>
    {failed ? <ErrorCard onRetry={() => setAgain(n => n + 1)} /> : words === undefined ? <Loading /> : words === null ? <EmptyCard icon="💬" title={t('par_update.nothing-yet')} message={t('par_update.nothing-yet-message')} />
      : <Paper padding={16}><Label color={c.paperLabel}>{t('par_update.from-name-subject', { ...(coach.called && { name: coach.called }), subject: drawnSubject(coach.subject) ? t(`b_profile.${coach.home}` as AppTextKey) : coach.subjectName /* as on Your profile and in the Menu */ })}</Label>
        <Title color={c.paperInk} style={{ marginVertical: 6 }}>{t('par_update.today-in-class')}</Title><T color={c.paperInk}>{words}</T>
        <Quiet color={c.paperMuted} style={{ marginTop: 10 }}>{t('par_update.reply-to-your-coach-shared-only-with-you')}</Quiet></Paper>}
  </Page>;
}
