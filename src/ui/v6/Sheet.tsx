// The one V6 overlay for the product: a sheet from the bottom, for a question that must be answered before going on.
// V6 itself never opens a pop-up; this uses its card, title and buttons (05-DECISIONS.md ruling 3).
import React, { useEffect, useState } from 'react';
import { Modal, Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { usePrototypeModalStyle } from '../PrototypeFrame';
import { Btn, useBottomSpace, useReducedMotion } from './kit';
import { SHEET, useBack } from './back';
import { useLook } from './look';
import { Quiet, Title } from './parts';

const WEB = Platform.OS === 'web', NO_RING = (WEB ? { outlineStyle: 'none' } : {}) as unknown as ViewStyle;
/** The second of two quick taps: whatever it lands on has just come up under the finger, so it presses nothing (QA-DEF-14201, 14202). */
export const SECOND_TAP_MS = 400;
/** `unsaved`: typed work that closing would lose, so Back, Escape and a tap beside the sheet ask first, as leaving a screen does. */
export function Sheet({ visible, onClose: close, title, unsaved = false, onAsk, children }: React.PropsWithChildren<{ visible: boolean; onClose: () => void; title: string; unsaved?: boolean; /** The question whether to leave has come up: what the coach pressed and has not begun yet is not done behind it (QA-DEF-14901). */ onAsk?: () => void }>) {
  const [asking, setAsking] = useState(false), onClose = () => { if (unsaved) { onAsk?.(); setAsking(true); } else close(); };
  useEffect(() => { if (!visible || !unsaved) setAsking(false); }, [visible, unsaved]);
  const [settled, setSettled] = useState(false);
  useEffect(() => { if (!visible) { setSettled(false); return; } const timer = setTimeout(() => setSettled(true), SECOND_TAP_MS); return () => clearTimeout(timer); }, [visible]);
  const { c, t } = useLook(), frame = usePrototypeModalStyle(), still = useReducedMotion(), bottom = useBottomSpace();
  useBack(SHEET, visible ? onClose : undefined);
  // On the web the overlay itself is the dialog, so it carries the name; the focus goes to the sheet, not to the dark part behind it.
  return <Modal visible={visible} aria-label={title} transparent animationType={still ? 'none' : Platform.OS === 'web' ? 'fade' : 'slide'} onRequestClose={onClose}>
    <View aria-hidden={!visible} style={[{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.sheet }, frame]}><View aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={onClose} style={{ flex: 1 }} />
      <View testID="v6-sheet" {...(WEB ? { tabIndex: -1 as const } : { role: 'dialog' as const, accessibilityViewIsModal: true, accessibilityLabel: title })} style={{ ...NO_RING, maxHeight: '85%', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: c.line, backgroundColor: c.base }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 20 + bottom }} keyboardShouldPersistTaps="handled"><Title size={21}>{title}</Title>{children}</ScrollView></View>
      {!settled && <View aria-hidden testID="v6-sheet-settling" onStartShouldSetResponder={() => true} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />}</View>
    {asking && <Ask visible title={t('shell.leave-title')} message={t('shell.leave-message')} yes={t('shell.leave')} no={t('shell.keep-editing')} onNo={() => setAsking(false)} onYes={() => { setAsking(false); close(); }} />}
  </Modal>;
}
/** A yes or no question. `busy` keeps it open while the answer is being saved. `onClose`: closed without an answer (Back, Escape, a tap beside it), when that is not the same as no. */
export function Ask({ visible, title, message, yes, no, onYes, onNo, onClose = onNo, busy = false }: { visible: boolean; title: string; message: string; yes: string; no: string; onYes: () => void; onNo: () => void; onClose?: () => void; busy?: boolean }) {
  return <Sheet visible={visible} title={title} onClose={() => { if (!busy) onClose(); }}><Quiet style={{ marginTop: 6, marginBottom: 16 }}>{message}</Quiet><Btn kind="main" title={yes} disabled={busy} onPress={onYes} /><View style={{ height: 10 }} /><Btn title={no} disabled={busy} onPress={onNo} /></Sheet>;
}
