// The one V6 overlay for the product: a sheet from the bottom, for a question that must be answered before going on.
// V6 itself never opens a pop-up; this uses its card, title and buttons (05-DECISIONS.md ruling 3).
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { usePrototypeModalStyle } from '../PrototypeFrame';
import { Btn, useBottomSpace, useReducedMotion } from './kit';
import { SHEET, useBack } from './back';
import { useLook } from './look';
import { Quiet, Title } from './parts';

/** `unsaved`: typed work that closing would lose, so Back, Escape and a tap beside the sheet ask first, as leaving a screen does. */
export function Sheet({ visible, onClose: close, title, unsaved = false, children }: React.PropsWithChildren<{ visible: boolean; onClose: () => void; title: string; unsaved?: boolean }>) {
  const [asking, setAsking] = useState(false), onClose = () => { if (unsaved) setAsking(true); else close(); };
  useEffect(() => { if (!visible || !unsaved) setAsking(false); }, [visible, unsaved]);
  const { c, t } = useLook(), frame = usePrototypeModalStyle(), still = useReducedMotion(), bottom = useBottomSpace();
  useBack(SHEET, visible ? onClose : undefined);
  return <Modal visible={visible} transparent animationType={still ? 'none' : Platform.OS === 'web' ? 'fade' : 'slide'} onRequestClose={onClose}>
    <View aria-hidden={!visible} style={[{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.sheet }, frame]}><Pressable aria-hidden focusable={false} tabIndex={-1} onPress={onClose} style={{ flex: 1 }} />
      <View testID="v6-sheet" role="dialog" accessibilityViewIsModal accessibilityLabel={title} style={{ maxHeight: '85%', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: c.line, backgroundColor: c.base }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 20 + bottom }} keyboardShouldPersistTaps="handled"><Title size={21}>{title}</Title>{children}</ScrollView></View></View>
    {asking && <Ask visible title={t('shell.leave-title')} message={t('shell.leave-message')} yes={t('shell.leave')} no={t('shell.keep-editing')} onNo={() => setAsking(false)} onYes={() => { setAsking(false); close(); }} />}
  </Modal>;
}
/** A yes or no question. `busy` keeps it open while the answer is being saved. `onClose`: closed without an answer (Back, Escape, a tap beside it), when that is not the same as no. */
export function Ask({ visible, title, message, yes, no, onYes, onNo, onClose = onNo, busy = false }: { visible: boolean; title: string; message: string; yes: string; no: string; onYes: () => void; onNo: () => void; onClose?: () => void; busy?: boolean }) {
  return <Sheet visible={visible} title={title} onClose={() => { if (!busy) onClose(); }}><Quiet style={{ marginTop: 6, marginBottom: 16 }}>{message}</Quiet><Btn kind="main" title={yes} disabled={busy} onPress={onYes} /><View style={{ height: 10 }} /><Btn title={no} disabled={busy} onPress={onNo} /></Sheet>;
}
