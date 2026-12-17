// V4+ 15.08 (UI): the CREATE side of reusable batch templates, and "plan dates from a template".
//  - BatchTemplateTools: on a batch's page, "Save this batch as a template" (shape taken from its recent classes) and a pack starter per launch pack.
//  - BatchTemplateApplyList: inside RepeatClassesCard, one button per saved template; the card plans the dates (nothing is created).
// Device-only store (src/curriculum/batchTemplates.ts, 20-template cap, fail closed). Both render nothing unless the personalisedSpace flag is on.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSpaceFlag } from './SpaceFlag';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { LAUNCH_PACKS, PACKS, loadTemplatesChecked, packStarterTemplate, saveTemplate, templateFromBatch, type BatchTemplate, type TemplateKV } from '../../curriculum';
import type { ClassSession } from '../../classes/model';
import { loadScheduleOverview } from '../../classes/service';
import { templateLine } from './BatchTemplatePicker';

const newTemplateId = () => `tpl-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const Btn = ({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, disabled && { opacity: 0.6 }]}><Text style={s.btnText}>{label}</Text></Pressable>;

export function BatchTemplateTools({ academy, kv, batch, timezone, now, newId = newTemplateId, loadSessions }: {
  academy: string; kv: TemplateKV; batch: { id: string; name: string; room: string }; timezone: string; now?: Date; newId?: () => string;
  loadSessions?: (academy: string, nowIso: string) => Promise<ClassSession[]>;
}) {
  const flag = useSpaceFlag();
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  if (!flag.ready || !flag.enabled) return null;
  const load = loadSessions ?? loadScheduleOverview;
  async function saveMine() {
    if (busy) return; setBusy(true); setMsg('');
    try {
      const at = now ?? new Date();
      let sessions: ClassSession[];
      try { sessions = await load(academy, at.toISOString()); } catch { setMsg('Could not read this batch\'s classes. Nothing was saved. Try again.'); return; }
      const t = templateFromBatch({ batch: { id: batch.id, name: batch.name, room: batch.room } as never, sessions, timezone, now: at, packCode: 'general', newId });
      if (!t) { setMsg('This batch has no recent classes to copy. Schedule a class first, then save it as a template.'); return; }
      const r = await saveTemplate(kv, academy, t);
      setMsg(r.ok ? `Saved as a template: ${t.name}.` : r.error);
    } finally { setBusy(false); }
  }
  async function starter(code: (typeof LAUNCH_PACKS)[number]) {
    if (busy) return; setBusy(true); setMsg('');
    try {
      const t = packStarterTemplate(PACKS[code]);
      const r = await saveTemplate(kv, academy, t);
      setMsg(r.ok ? `Saved the ${PACKS[code].label} starter. Choose its days when you plan dates.` : r.error);
    } finally { setBusy(false); }
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Batch templates</Text>
    <Text style={s.small}>Keep this batch's days, time and length to reuse for a new batch. No child details are saved. Stored on this device.</Text>
    <Btn label="Save this batch as a template" disabled={busy} onPress={() => { void saveMine(); }} />
    {LAUNCH_PACKS.map(code => <Btn key={code} label={`Add ${PACKS[code].label} starter`} disabled={busy} onPress={() => { void starter(code); }} />)}
    {!!msg && <Text accessibilityRole="alert" style={s.small}>{msg}</Text>}
  </View>;
}

export function BatchTemplateApplyList({ academy, kv, disabled, onApply }: { academy: string; kv: TemplateKV; disabled?: boolean; onApply: (t: BatchTemplate) => void }) {
  const flag = useSpaceFlag();
  const [list, setList] = useState<BatchTemplate[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    if (flag.enabled) loadTemplatesChecked(kv, academy).then(r => { if (live) { setFailed(!r.ok); setList(r.ok ? r.list : []); } }, () => { if (live) { setFailed(true); setList([]); } });
    return () => { live = false; };
  }, [flag.enabled, academy]);
  if (!flag.ready || !flag.enabled) return null;
  if (failed) return <View style={s.list}><Text accessibilityRole="alert" style={s.small}>Could not read your saved templates on this device. You can still plan dates by hand below.</Text></View>;
  if (!list.length) return null;
  return <View style={s.list}>
    <Text style={s.label}>Plan dates from a template</Text>
    {list.map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Plan dates from ${t.name}`} disabled={disabled} onPress={() => onApply(t)} style={s.row}>
      <Text style={s.rowTitle}>{t.name}</Text><Text style={s.small}>{templateLine(t)}</Text>
    </Pressable>)}
    <Text style={s.small}>Fills the days and times, then shows the dates. Nothing is created until you tap Create.</Text>
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12, gap: 6 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, small: { color: c.text, opacity: 0.7, fontSize: 12.5, lineHeight: 18 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 4, alignItems: 'center', minHeight: 44, justifyContent: 'center' }, btnText: { color: c.surface, fontWeight: '700' },
  list: { gap: 6, marginTop: 8 }, label: { color: c.text, fontWeight: '600' }, row: { minHeight: 44, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: c.text, justifyContent: 'center' }, rowTitle: { color: c.text, fontWeight: '700' },
});
