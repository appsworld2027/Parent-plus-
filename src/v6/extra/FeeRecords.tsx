// Fee records (V6-XSC-32 to 37) in the shell: who may open them, Back, and the bars. What is inside is FeeViews.tsx; useFeeRecords owns every rule, request and message.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View, type ScrollView } from 'react-native';
import { useAuth, type Academy } from '../../auth/AuthProvider';
import { appRole, canOpenTab } from '../../auth/role';
import { useFeeRecords } from '../../fees/FeesScreen';
import { useBusyRelease } from '../../ui/saveGuard';
import { BottomBar } from '../../ui/v6/bars';
import { TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Quiet } from '../../ui/v6/parts';
import { EmptyCard } from '../../ui/v6/states';
import { useStillUnasked } from '../../ui/v6/still';
import { Body } from '../shell/Frame';
import { useShell, useUnsaved } from '../shell/context';
import type { V6Screen } from '../shell/lane';
import { FeeViews, feeTitle } from './FeeViews';

/** Who may open Fees is the earlier app's own rule. Nobody else gets as far as a request. */
export const FeeRecords: V6Screen = ({ params }) => {
  const { t } = useLook(), shell = useShell(), { academy, session } = useAuth();
  if (!academy || !session || !canOpenTab(appRole(academy), 'Fees')) return <View style={{ flex: 1 }}><TitleBar title={t('fees.fees')} onBack={shell.back} />
    <Body><EmptyCard icon="₹" title={t('fees.owner-only-title')} message={t('fees.owner-only')} action={t('common.back-to-today')} onPress={() => shell.tab('today')} /></Body><BottomBar tab={null} onTab={shell.tab} /></View>;
  return <Open key={academy.id} academy={academy} owner={session.user.id} invoice={params.invoice} />;
};
function Open({ academy, owner, invoice }: { academy: Academy; owner: string; /** Opened from one child on Fees: straight at that record. */ invoice?: string }) {
  const { t } = useLook(), shell = useShell(), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [dirty, setDirty] = useState(false), [saving, setSaving] = useState(false), top = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), []);
  const fee = useFeeRecords({ academy, owner, onDirtyChange: setDirty, onBusyChange: setSaving, onViewChange: top, inPlace: true, still: useStillUnasked() });
  useEffect(() => { if (invoice) void fee.openInvoice(invoice); }, [invoice]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the screen opens
  useUnsaved(dirty); useBusyRelease(saving, () => setSaving(false));
  const pleaseWait = () => shell.toast(t('shell.wait-for-save')), wait = useRef(pleaseWait); wait.current = pleaseWait;
  // While something is being saved nobody leaves, also not with the phone's own Back button (this handler is added last, so it answers first).
  useEffect(() => { if (!saving) return; const sub = BackHandler.addEventListener('hardwareBackPress', () => { wait.current(); return true; }); return () => sub.remove(); }, [saving]);
  const unlessSaving = (go: () => void) => { if (saving) pleaseWait(); else go(); };
  const { title, sub } = feeTitle(fee, t); // The line says who takes the money: whole, on the page. A title bar has one line and may end in … (V6.5 CHG-28).
  return <View ref={fee.screen} style={{ flex: 1 }}><TitleBar title={title} onBack={() => unlessSaving(shell.back)} />
    <Body scrollRef={scroll}>{!!sub && <Quiet style={{ marginTop: 4 }}>{sub}</Quiet>}<FeeViews fee={fee} academy={academy} owner={owner} /></Body>
    <BottomBar tab={null} onTab={tab => unlessSaving(() => shell.tab(tab))} /></View>;
}
