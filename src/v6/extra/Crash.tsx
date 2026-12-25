// V6-XSC-11 "Let's reopen this screen": a screen failed while it was being drawn. Shown by src/ErrorBoundary.tsx, which keeps its own plain page for the case
// that these V6 parts are what failed.
import React from 'react';
import { Btn, T } from '../../ui/v6/kit';
import { SCREEN, useBack } from '../../ui/v6/back';
import { useLook } from '../../ui/v6/look';
import { PlainPage } from './parts';

export function Crash({ reference, onRetry }: { reference?: string; onRetry: () => void }) {
  const { t, c } = useLook(), line = { textAlign: 'center', marginBottom: 8 } as const;
  useBack(SCREEN, onRetry); // the phone's and the browser's Back reopen the app instead of leaving it (QA-DEF-13508)
  return <PlainPage testID="v6-crash" title={t('crash.title')}>
    <T size={13} color={c.muted} style={line}>{t('crash.why')}</T>
    <T selectable size={13} color={c.muted} style={line}>{t('crash.reference', { reference: reference ?? t('crash.no-reference') })}</T>
    <Btn kind="main" title={t('shell.try-again')} onPress={onRetry} style={{ marginTop: 12 }} />
  </PlainPage>;
}
