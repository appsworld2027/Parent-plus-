import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { NOT_EMERGENCY, SAFEGUARDING_NOTE, CATEGORIES, OUTCOMES } from './rules';
import { useSupportCases, type SupportProps } from './useSupportCases';

const Btn = ({ label, text, onPress, disabled, soft }: { label: string; text?: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;
export function SupportCasesCard(props: SupportProps) {
  const h = useSupportCases(props);
  const report = <View style={s.sub}>
    <Text accessibilityRole="header" style={s.bold}>Report a problem</Text>
    <Text style={s.small}>Technical details only. No student names, contacts or tokens. Describe what went wrong. Do not include phone numbers, emails or keys. Nothing is stored; you choose where to share it.</Text>
    <TextInput accessibilityLabel="Problem description" value={h.problem} onChangeText={h.setProblem} placeholder="What went wrong? Do not include names or numbers." multiline style={s.input} />
    <Btn label="Prepare report" soft onPress={() => { void h.prepare(); }} />
    {!!h.preview && <><TextInput accessibilityLabel="Report preview" value={h.preview} editable={false} multiline style={s.input} />
      <Text style={s.small}>(Check it yourself: other personal details may remain.)</Text>{!!h.pNote && <Text accessibilityRole="alert" style={s.err}>{h.pNote}</Text>}</>}
    {!!h.pErr && <Text accessibilityRole="alert" style={s.err}>{h.pErr}</Text>}{!!h.pMsg && <Text accessibilityRole="alert" style={s.small}>{h.pMsg}</Text>}
    <Btn label="Share problem report" onPress={() => { void h.share(); }} />
  </View>;
  const head = <><Text accessibilityRole="header" style={s.title}>Support and safety cases</Text><Text style={s.bold}>{NOT_EMERGENCY}</Text></>;
  if (h.loading) return <View style={s.card}>{head}<Text style={s.small}>Loading…</Text></View>;
  return <View style={s.card}>
    {head}
    <Text style={s.small}>Private to you. A case closes only when you record an outcome.</Text>
    {!!h.callNow && <View accessibilityRole="alert" style={s.alertBox}><Text style={s.alertText}>{h.callNow}</Text>{h.canAlertAgain && <Btn label="Send alert again" soft disabled={h.busy} onPress={() => { void h.alertAgain(); }} />}</View>}
    {!!h.notice && <Text accessibilityRole="alert" style={s.small}>{h.notice}</Text>}
    {h.failed ? <Text accessibilityRole="alert" style={s.err}>Cases could not be loaded. Nothing was changed.</Text> : <>
      {!h.open.length && <Text style={s.small}>No open cases.</Text>}
      {h.open.map(k => <View key={k.id} style={s.row}>
        <Text style={s.bold}>{k.urgency === 'urgent' ? 'Urgent · ' : ''}{k.category}: {k.summary}</Text>
        <View style={s.wrap}>{OUTCOMES.map(o => <Btn key={o} label={`Close ${k.summary} as ${o}`} text={o} soft disabled={h.busy} onPress={() => { void h.close(k, o); }} />)}</View>
      </View>)}
      {h.closed.map(k => <View key={k.id} style={s.row}><Text style={s.bold}>{k.summary}</Text><Text style={s.small}>Closed: {k.outcome}</Text></View>)}
    </>}
    {!!h.error && <Text accessibilityRole="alert" style={s.err}>{h.error}</Text>}
    {h.stale && <Btn label="Try again" soft onPress={() => { void h.reload(); }} />}
    <View style={s.wrap}>{CATEGORIES.map(x => <Btn key={x} label={`Category ${x}`} text={h.cat === x ? `✓ ${x}` : x} soft onPress={() => h.setCat(x)} />)}</View>
    <Btn label={h.urgent ? 'Urgency: urgent (tap for normal)' : 'Urgency: normal (tap for urgent)'} soft onPress={h.toggleUrgent} />
    <TextInput accessibilityLabel="Case summary" value={h.text} onChangeText={h.setText} placeholder="What happened? (no phone numbers)" style={s.input} />
    <Btn label="Open a case" disabled={h.busy} onPress={() => { void h.addCase(); }} />
    <Text style={s.small}>{SAFEGUARDING_NOTE}</Text>
    {report}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, sub: { marginTop: 16 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, alertBox: { borderWidth: 2, borderColor: '#B3261E', borderRadius: 12, padding: 10, marginTop: 10 }, alertText: { color: '#B3261E', fontWeight: '700' }, row: { marginTop: 10 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
