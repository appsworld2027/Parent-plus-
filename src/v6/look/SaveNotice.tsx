// A choice that has not reached the account yet stays on screen, and the coach is told.
import React from 'react';
import { Banner } from '../../ui/v6/parts';
import { useLook } from '../shell';
import { useSaveState } from './saved';

export function SaveNotice() {
  const save = useSaveState(), { t } = useLook();
  if (save !== 'unsaved' && save !== 'refused') return null;
  return <Banner>{t(save === 'unsaved' ? 'personalise.not-saved' : 'personalise.not-accepted')}</Banner>;
}
