import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { PAGE_FIELDS, type PageValues } from './page';
import { CHANNEL_LABELS, CONTACT_CHANNELS, MODE_LABELS, TEACHING_MODES, type ContactChannel, type PageV2Values, type TeachingMode } from './pageV2';
import { editorErrors, previewPage, type EditorCtx } from './pageEditor';
import { PublicCardV2 } from './PublicCoachPage';
import { addRoadmapProgramme } from './programmes';

// 8.10 / 8.11: the V4+ coach page editor. Every keystroke re-runs the shared validators and re-renders the same public component in preview mode.
// The parent owns saving (savePageV2 / saveSharedPage) and the roster; nothing here is public until the coach shares.
export type EditorInitial = { v1: PageValues; v2: PageV2Values };
type Props = { initial: EditorInitial; roster: string[]; ctx: EditorCtx; onSave: (v1: PageValues, v2: PageV2Values) => Promise<void>; prefilled?: (keyof PageValues)[]; busy?: boolean; shared?: boolean; serverErrors?: Record<string, string>; roadmap?: { name: string; themes: string[] | null }[] };
const toggle = <T,>(list: readonly T[], x: T): T[] => list.includes(x) ? list.filter(i => i !== x) : [...list, x];

function Check({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={label} onPress={onPress} style={[s.check, on && s.checkOn]}><Text style={[s.checkLabel, on && s.checkLabelOn]}>{label}</Text></Pressable>;
}
function Field({ label, hint, error, id, children }: { label: string; hint?: string; error?: string; id: string; children: React.ReactNode }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>{children}{!!hint && <Text style={s.hint}>{hint}</Text>}{!!error && <Text testID={`error-${id}`} accessibilityRole="alert" style={s.error}>{error}</Text>}</View>;
}
export function PageEditorV2({ initial, roster, ctx, onSave, prefilled = [], busy, shared = false, serverErrors, roadmap = [] }: Props) {
  const [v1, setV1] = useState(initial.v1), [v2, setV2] = useState(initial.v2), [saving, setSaving] = useState(false), [note, setNote] = useState('');
  const errors = useMemo(() => ({ ...(serverErrors ?? {}), ...editorErrors(v1, v2, roster) }), [v1, v2, roster, serverErrors]);
  const hasErrors = Object.keys(errors).length > 0, blocked = !!busy || saving, label = shared ? 'Save changes' : 'Save draft';
  const save = async () => { if (blocked) return; if (hasErrors) { setNote('Fix the fields marked above before saving.'); return; } setSaving(true); setNote(''); try { await onSave(v1, v2); setNote('Saved.'); } catch { setNote('Your page was not saved. Your entries are still here; try again.'); } finally { setSaving(false); } };
  const setProgramme = (i: number, patch: Partial<{ name: string; outcomes: string[] }>) => setV2(cur => ({ ...cur, programmes: cur.programmes.map((p, j) => j === i ? { ...p, ...patch } : p) }));
  return <View testID="page-editor" style={s.wrap}>
    {PAGE_FIELDS.map(f => <Field key={f.key} id={f.key} label={f.label} hint={prefilled.includes(f.key) && v1[f.key] ? 'Suggested for you. Change anything.' : f.hint} error={errors[f.key]}>
      <TextInput accessibilityLabel={f.label} multiline={f.multiline} value={v1[f.key]} maxLength={f.key === 'about' ? 600 : 120} onChangeText={t => setV1(cur => ({ ...cur, [f.key]: t }))} style={s.input} /></Field>)}
    <Field id="slug" label="Link name" hint="Your page address: /c/your-link-name. Letters, digits and single hyphens." error={errors.slug}>
      <TextInput accessibilityLabel="Link name" autoCapitalize="none" value={v2.slug} maxLength={40} onChangeText={t => setV2(cur => ({ ...cur, slug: t.toLowerCase() }))} style={s.input} /></Field>
    {([['experience', 'Experience', 300], ['qualifications', 'Qualifications', 300], ['philosophy', 'Teaching philosophy', 400]] as const).map(([k, label, max]) =>
      <Field key={k} id={k} label={label} hint="Optional. Only what is true; leave empty to hide this section." error={errors[k]}>
        <TextInput accessibilityLabel={label} multiline value={v2[k]} maxLength={max} onChangeText={t => setV2(cur => ({ ...cur, [k]: t }))} style={s.input} /></Field>)}
    <Field id="teaching_modes" label="How you teach" error={errors.teaching_modes}><View style={s.row}>{TEACHING_MODES.map(m => <Check key={m} label={MODE_LABELS[m]} on={v2.teaching_modes.includes(m)} onPress={() => setV2(cur => ({ ...cur, teaching_modes: toggle<TeachingMode>(cur.teaching_modes, m) }))} />)}</View></Field>
    <Field id="contact_channels" label="Other ways parents can reach you" hint="Parents still send the request in the app first." error={errors.contact_channels}><View style={s.row}>{CONTACT_CHANNELS.map(ch => <Check key={ch} label={CHANNEL_LABELS[ch]} on={v2.contact_channels.includes(ch)} onPress={() => setV2(cur => ({ ...cur, contact_channels: toggle<ContactChannel>(cur.contact_channels, ch) }))} />)}</View></Field>
    <Text accessibilityRole="header" style={s.strong}>Programmes</Text>
    {errors.programmes ? <Text testID="error-programmes" style={s.error}>{errors.programmes}</Text> : null}
    {v2.programmes.map((p, i) => <View key={i} style={s.item}>
      <Field id={`programmes.${i}.name`} label={`Programme ${i + 1} name`} error={errors[`programmes.${i}.name`]}><TextInput accessibilityLabel={`Programme ${i + 1} name`} value={p.name} maxLength={60} onChangeText={t => setProgramme(i, { name: t })} style={s.input} /></Field>
      <Field id={`programmes.${i}.outcomes`} label="What learners take away (one per line)" error={errors[`programmes.${i}.outcomes`] ?? p.outcomes.map((_, j) => errors[`programmes.${i}.outcomes.${j}`]).find(Boolean)}>
        <TextInput accessibilityLabel={`Programme ${i + 1} outcomes`} multiline value={p.outcomes.join('\n')} onChangeText={t => setProgramme(i, { outcomes: t.split('\n') })} style={s.input} /></Field>
      <Pressable accessibilityRole="button" accessibilityLabel={`Remove programme ${i + 1}`} onPress={() => setV2(cur => ({ ...cur, programmes: cur.programmes.filter((_, j) => j !== i) }))}><Text style={s.link}>Remove programme</Text></Pressable>
    </View>)}
    {v2.programmes.length < 6 && <Pressable accessibilityRole="button" accessibilityLabel="Add a programme" onPress={() => setV2(cur => ({ ...cur, programmes: [...cur.programmes, { name: '', outcomes: [] }] }))}><Text style={s.link}>Add a programme</Text></Pressable>}
    {/* 8.06: only classes with an approved roadmap are offered; the themes go through the same validators as typed programmes. */}
    {roadmap.filter(r => r.themes?.length && !v2.programmes.some(p => p.name.trim().toLowerCase() === r.name.trim().toLowerCase())).map(r => <Pressable key={r.name} accessibilityRole="button" accessibilityLabel={`Add programme from my roadmap: ${r.name}`} onPress={() => setV2(cur => addRoadmapProgramme(cur, r.name, r.themes))}><Text style={s.link}>Add from my roadmap: {r.name}</Text></Pressable>)}
    {hasErrors && <Text testID="page-editor-errors" style={s.error}>Fix the fields marked above before saving.</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={blocked} onPress={() => void save()} style={[s.button, blocked && s.disabled]}><Text style={s.buttonLabel}>{label}</Text></Pressable>
    {!!note && <Text testID="page-editor-note" accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.hint}>{note}</Text>}
    <Text accessibilityRole="header" style={s.strong}>Live preview</Text>
    <View testID="page-live-preview"><PublicCardV2 page={previewPage(v1, v2, ctx)} preview /></View>
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 12 }, field: { gap: 6 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, item: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline },
  label: { fontSize: 12.5, fontWeight: '600', color: c.muted }, hint: { fontSize: 12.5, lineHeight: 18, color: c.muted }, error: { fontSize: 12.5, color: c.rose }, strong: { fontSize: 14, fontWeight: '700', color: c.text },
  link: { fontSize: 13.5, fontWeight: '600', color: c.sky, paddingVertical: 6 },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  check: { borderRadius: 999, borderWidth: 1, borderColor: c.outline, paddingHorizontal: 12, paddingVertical: 8 }, checkOn: { backgroundColor: c.sun, borderColor: c.sun }, checkLabel: { fontSize: 13.5, color: c.text }, checkLabelOn: { color: c.black, fontWeight: '600' },
  button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, disabled: { opacity: 0.5 }, buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black },
});
