// Growth of the business is the academy's, not an invited coach's (QA-DEF-13435, review of #766). Whatever door leads here, that coach reads no number of the owner's.
import React from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import type { AppTextKey } from '../../library';
import { useLook } from '../../ui/v6/look';
import { EmptyCard } from '../../ui/v6/states';
import { Page } from '../shell/Frame';
import { useShell } from '../shell/context';
import type { V6Screen } from '../shell/lane';

export const ownersOnly = (Screen: V6Screen, title: AppTextKey): V6Screen => function OwnersOnly(props) {
  const { t } = useLook(), { tab } = useShell();
  if (appRole(useAuth().academy) !== 'Coach') return <Screen {...props} />;
  return <Page title={t(title)}><EmptyCard icon="📈" title={t('growth.owner-only-title')} message={t('growth.owner-only')} action={t('common.back-to-today')} onPress={() => tab('today')} /></Page>;
};
