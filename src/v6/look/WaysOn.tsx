// Profile and Skip at the top of Make it yours and Library (V6-R-65).
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { HeadButton } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { useShell } from '../shell/context';

export function WaysOn() {
  const { t } = useLook(), shell = useShell(), role = useAuth().academy?.role;
  // A coach who joined an academy has no page of their own (QA-DEF-13346).
  return <>{role !== 'coach' && <HeadButton title={t('personalise.profile')} label={t('personalise.back-to-your-profile')} onPress={() => shell.to('profprev')} />}<HeadButton title={t('personalise.skip')} label={t('personalise.skip-to-today')} onPress={() => shell.tab('today')} /></>;
}
