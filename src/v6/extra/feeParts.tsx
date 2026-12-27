// Small drawings the fee records share, all from the V6 parts. `Choice` is V6's chip, with a tick when chosen so that colour is not the only sign (QA-PC-007; the payment methods keep their bare words, FeesP101), that can also be switched off while something is being saved.
import React from 'react';
import { View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { Chip, FieldBox, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Initial, ListRow } from '../../ui/v6/parts';
import { SMALL } from './parts';

type Kids = React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>;
/** One thing under the other, with room between them for 44-point touch areas. */
export const Stack = ({ children, style }: Kids) => <View style={[{ gap: 10 }, style]}>{children}</View>;
export function Warning({ children }: Kids) { const { c } = useLook(); return <T size={13} color={c.warn}>{children}</T>; }
/** The answer to a save, read aloud when it appears. */
export function Said({ children }: Kids) { const { c } = useLook(); return <T accessibilityLiveRegion="polite" size={13} color={c.soft}>{children}</T>; }
export const Choices = ({ children, ...group }: Kids & { accessibilityRole?: 'radiogroup'; 'aria-labelledby'?: string }) => <View {...group} style={{ flexDirection: 'row', flexWrap: 'wrap', marginVertical: 2 }}>{children}</View>;
export function Choice({ title, on, onPress, disabled = false, role = 'button' }: { title: string; on: boolean; onPress: () => void; disabled?: boolean; role?: 'button' | 'radio' }) {
  const { c } = useLook();
  return <Tap reach={{ top: 6, right: 2, bottom: 6, left: 2 }} accessibilityRole={role} accessibilityLabel={title} accessibilityState={role === 'radio' ? { checked: on, disabled } : { selected: on, disabled }} {...(role === 'radio' ? { 'aria-checked': on } : { 'aria-pressed': on })} disabled={disabled} onPress={onPress}
    style={{ ...SMALL, justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip, marginVertical: 6, marginRight: 6, opacity: disabled ? 0.4 : 1 }}>
    <T size={12.5} weight={600} color={on ? c.onAccent : c.ink}>{on && role === 'button' ? `✓ ${title}` : title}</T></Tap>;
}
export const Status = ({ title, paid = false, testID }: { title: string; paid?: boolean; testID?: string }) => <View testID={testID}><Chip title={title} on={paid} /></View>;
export function PersonRow({ name, sub, status, paid, label, onPress, disabled, last, testID = 'fee-row' }: { name: string; sub: string; status: string; paid?: boolean; label: string; onPress: () => void; disabled: boolean; last: boolean; testID?: string }) {
  return <Tap testID={testID} reach={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={{ opacity: disabled ? 0.4 : 1 }}>
    <ListRow last={last} lead={<View testID="fee-avatar"><Initial name={name} /></View>} title={name} sub={sub} right={<Status testID="fee-chip" title={status} paid={paid} />} /></Tap>;
}
export const Field = ({ label, value, onChange, disabled, money = false, max, hint, wrong, ...more }: { label: string; value: string; onChange: (text: string) => void; disabled: boolean; money?: boolean; max?: number; hint?: string; /** The mistake in it, in words. */ wrong?: string | null } & Pick<TextInputProps, 'keyboardType'>) =>
  <FieldBox label={label} value={value} onChangeText={onChange} editable={!disabled} maxLength={max} placeholder={hint} error={wrong} autoCorrect={false} autoCapitalize="none" keyboardType={money ? 'decimal-pad' : 'default'} {...more} />;
