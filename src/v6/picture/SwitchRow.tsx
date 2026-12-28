// V6.6's row with a switch (`swRow`): the title, what on and off mean, and the switch. The whole row is the control.
import React from 'react';
import { View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

export function SwitchRow({ on, title, message, onChange, disabled }: { on: boolean; title: string; message: string; onChange: (on: boolean) => void; disabled?: boolean }) {
  const { c } = useLook();
  return <Tap reach={{ top: 0, right: 0, bottom: 0, left: 0 }} role="switch" accessibilityLabel={title} accessibilityHint={message} accessibilityState={{ checked: on, disabled }} aria-checked={on} disabled={disabled} onPress={() => onChange(!on)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, width: '100%' }}>
    <View style={{ flex: 1 }}><T weight={700}>{title}</T><T size={12} line={1.35} color={c.muted} style={{ marginTop: 2 }}>{message}</T></View>
    <View aria-hidden style={{ width: 46, height: 28, borderRadius: 28, padding: 3, backgroundColor: on ? c.main : c.bandLine, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.white }} /></View>
  </Tap>;
}
