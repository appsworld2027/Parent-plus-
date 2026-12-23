// Fee records (V6-XSC-32 to 37) in the shell: who may open them, Back, and the bars. What is inside is FeeViews.tsx; useFeeRecords owns every rule, request and message.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View, type ScrollView } from 'react-native';
import { useAuth, type Academy } from '../../auth/AuthProvider';
import { appRole, canOpenTab } from '../../auth/role';
import { useFeeRecords } from '../../fees/FeesScreen';
import { SAVE_WAIT_MESSAGE, useBusyRelease } from '../../ui/saveGuard';
import { BottomBar } from '../../ui/v6/bars';
import { TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { EmptyCard } from '../../ui/v6/states';
import { Body } from '../shell/Frame';
import { useShell, useUnsaved } from '../shell/context';
import type { V6Screen } from '../shell/lane';
import { FeeViews, feeTitle } from './FeeViews';

/** Who may open Fees is the earlier app's own rule. Nobody else gets as far as a request. */
export const FeeRecords: V6Screen = () => {
  const { t } = useLook(), shell = useShell(), { academy, session } = useAuth();
  if (!academy || !session || !canOpenTab(appRole(academy), 'Fees')) return <View style={{ flex: 1 }}><TitleBar title={t('fees.fees')} onBack={shell.back} />
    <Body><EmptyCard icon="₹" title={t('fees.owner-only-title')} message={t('fees.owner-only')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>;
  return <Open key={academy.id} academy={academy} owner={session.user.id} />;
};
function Open({ academy, owner }: { academy: Academy; owner: string }) {
  const { t } = useLook(), shell = useShell(), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [dirty, setDirty] = useState(false), [saving, setSaving] = useState(false), top = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), []);
  const fee = useFeeRecords({ academy, owner, onDirtyChange: setDirty, onBusyChange: setSaving, onViewChange: top });
  useUnsaved(dirty); useBusyRelease(saving, () => setSaving(false));
  const wait = useRef(shell.toast); wait.current = shell.toast;
  // While something is being saved nobody leaves, also not with the phone's own Back button (this handler is added last, so it answers first).
  useEffect(() => { if (!saving) return; const sub = BackHandler.addEventListener('hardwareBackPress', () => { wait.current(SAVE_WAIT_MESSAGE); return true; }); return () => sub.remove(); }, [saving]);
  const unlessSaving = (go: () => void) => { if (saving) shell.toast(SAVE_WAIT_MESSAGE); else go(); };
  return <View ref={fee.screen} style={{ flex: 1 }}><TitleBar {...feeTitle(fee, t)} onBack={() => unlessSaving(shell.back)} />
    <Body scrollRef={scroll}><FeeViews fee={fee} academy={academy} owner={owner} /></Body>
    <BottomBar tab={null} onTab={tab => unlessSaving(() => shell.tab(tab))} /></View>;
}
