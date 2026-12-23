// Prototype v4 view `upi` (CP-I3, CP-I4). Presentational: the parent says paid, the coach confirms once. No money moves in the app.
import React, { useRef, useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { formatFee } from '../roster/model';
import type { PaymentTarget } from './money';
import { upiLink } from './upiLink';

type Props = { role: 'coach' | 'parent'; target: PaymentTarget; claimId: string | null; onClaim: () => Promise<void>; onConfirm: () => Promise<void> };
/** One tap at a time, and what the card knows about a claim. Also used by the V6 drawing of the coach's side (src/v6/extra). */
export function useUpiPay(target: PaymentTarget, claimId: string | null) {
  const busy = useRef(false);
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'failed'>('idle');
  const due = target.amount_paise;
  // A second tap while saving, or after success, never reaches the service (the database also returns the same receipt).
  async function once(action: () => Promise<void>) {
    if (busy.current || state === 'done') return;
    busy.current = true; setState('saving');
    try { await action(); setState('done'); } catch { setState('failed'); } finally { busy.current = false; }
  }
  const says = !!claimId || target.open_claim;
  return { state, once, due, says, /** QA-DEF-6440: when the coach has something to see. */ coachSees: says || (due > 0 && !target.vpa) };
}
export function UpiPayCard({ role, target, claimId, onClaim, onConfirm }: Props) {
  const { state, once, due, says, coachSees } = useUpiPay(target, claimId);
  const [copied, setCopied] = useState(false);
  const link = target.vpa && target.payee && due > 0 ? upiLink({ vpa: target.vpa, payee: target.payee, amountPaise: due, note: target.note }) : null;
  // QA-DEF-6440: the pay panel is a PARENT control. A coach sees the card only to confirm a parent's claim (or to be told to add a UPI id).
  if (role === 'coach' && !coachSees) return null;
  return <View style={s.card}>
    {role === 'parent' && <Text accessibilityRole="header" style={s.title}>Pay by UPI · {formatFee(due)} due</Text>}
    {role === 'parent' && <Text style={s.body}>Plain UPI link. The app never moves money and never marks anything paid on its own.</Text>}
    {due <= 0 ? <Text style={s.body}>Nothing is due.</Text>
      : !target.vpa ? <Text style={s.body}>{role === 'coach' ? 'Add your UPI id in payment details so parents can pay you.' : 'The coach has not added a UPI id yet. Ask them how to pay.'}</Text>
      : role === 'parent' ? (link ? <View style={s.sub}>
        {/* QA-DEF-6435: a friendly button; the raw upi:// text is never shown. */}
        <Text style={s.body} testID="upi-payee">Pay {target.payee} · UPI id {target.vpa}</Text>
        <Btn label={`Pay ${formatFee(due)} in your UPI app`} onPress={() => { void Linking.openURL(link).catch(() => {}); }} disabled={false} />
        <Btn label={copied ? 'UPI link copied' : 'Copy UPI link'} onPress={() => {
          if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
          } else {
            void Share.share({ message: link }).catch(() => {});
          }
        }} disabled={false} />
      </View> : <Text style={s.body}>The UPI details need fixing before you can pay here.</Text>) : null}
    {role === 'parent' && due > 0 && link && !says && state !== 'done' && <Btn label="I have paid" onPress={() => { void once(onClaim); }} disabled={state === 'saving'} />}
    {says && <Text style={s.pill}>Parent says paid</Text>}
    {role === 'coach' && says && state !== 'done' && <View style={s.sub}>
      <Text accessibilityRole="header" style={s.title}>You check your bank</Text>
      <Text style={s.body}>Confirm only when the money arrived. Tapping twice records one receipt.</Text>
      <Btn label="Confirm receipt" onPress={() => { void once(onConfirm); }} disabled={state === 'saving'} />
    </View>}
    {state === 'done' && <Text accessibilityLiveRegion="polite" style={s.ok}>{role === 'coach' ? 'Receipt recorded once.' : 'Sent. The coach will check and confirm.'}</Text>}
    {state === 'failed' && <Text accessibilityLiveRegion="polite" style={s.err}>Not saved. Check the connection and try again.</Text>}
  </View>;
}
function Btn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} style={[s.button, disabled && { opacity: 0.5 }]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, padding: 14, borderRadius: 18, gap: 12 }, sub: { gap: 10, borderTopWidth: 1, borderColor: c.border, paddingTop: 12 },
  title: { color: c.text, fontSize: 15.5, fontWeight: '700' }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  link: { color: c.text, fontSize: 12, lineHeight: 18, backgroundColor: c.raised, padding: 10, borderRadius: 12 },
  pill: { alignSelf: 'flex-start', color: '#4A3A0A', backgroundColor: c.sun, fontSize: 12, fontWeight: '800', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  ok: { color: c.mint, fontSize: 13, fontWeight: '700' }, err: { color: c.rose, fontSize: 13, fontWeight: '700' },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: c.black, fontSize: 13.5, fontWeight: '800' },
});
