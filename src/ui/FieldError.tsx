import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { splitReference } from '../auth/flows';
import { FIELD_ERROR_TEXT, FIELD_ERROR_BG } from './fieldErrorColors';

// ONB-R03: the ONE inline error for the whole app. Text sits directly under the field it belongs to: red on pale yellow
// (5.9:1, proved in tests/w1-foundations.test.ts), a line of text and never a button-sized block. Show it on blur or submit.
export { FIELD_ERROR_TEXT, FIELD_ERROR_BG };

/** Spread on the input the error belongs to, with the same id given to <FieldError id=...>, so screen readers read the error with the field. */
export function fieldA11y(errorId: string, message?: string | null): Record<string, unknown> {
  return message ? { 'aria-describedby': errorId, 'aria-invalid': true } : {};
}

/** announce: make this one error a live alert (only the first error on a screen should announce). A support reference ("PP-...") sits behind a collapsed "Details" fold. */
export function FieldError({ id, message, announce = false }: { id: string; message?: string | null; announce?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!message) return null;
  const { message: text, reference } = splitReference(message);
  return <View {...(announce ? { accessibilityRole: 'alert' as const, role: 'alert' as const } : {})} style={s.wrap}>
    <Text nativeID={id} testID="field-error" style={s.error}>{text}</Text>
    {!!reference && <Pressable accessibilityRole="button" accessibilityLabel="Details" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={() => setOpen(v => !v)} hitSlop={8} style={s.toggle}>
      <Text style={s.detail}>Details</Text>
    </Pressable>}
    {!!reference && open && <Text testID="field-error-reference" selectable style={s.detail}>Reference: {reference}</Text>}
  </View>;
}
const s = StyleSheet.create({
  wrap: { alignSelf: 'flex-start', maxWidth: '100%' },
  error: { color: FIELD_ERROR_TEXT, backgroundColor: FIELD_ERROR_BG, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, fontSize: 12.5, lineHeight: 17, fontWeight: '700', alignSelf: 'flex-start' },
  toggle: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', paddingHorizontal: 10 },
  detail: { color: '#FFE9A0', fontSize: 12.5, lineHeight: 17, fontWeight: '600', paddingHorizontal: 10, textDecorationLine: 'underline' },
});
