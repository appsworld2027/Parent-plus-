import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import { loadRoster, saveBatch, saveStudent } from '../roster/service';
import { saveClass } from '../classes/service';
import { listObservations } from '../observations/service';
import type { Observation } from '../observations/model';
import { TeachingPathCard } from '../teachingpath/TeachingPathCard';
import { QuickStart } from '../quickstart/QuickStart';
import { buildQuickStartDeps, todayInZone } from '../quickstart/wire';
import type { Deps } from '../quickstart/plan';

// v4 menu pages that used to land on a general tab (QA-DEF-902 / QA-DEF-2208 / QA-DEF-2506, P104).
// Prototype: coach-plus-prototype-v4.html V.paths, V.updates, V.quick. Loaders are props so tests run without a backend.
type BatchRow = { id: string; name: string; archived_at: string | null };
type Load<T> = { kind: 'loading' } | { kind: 'failed' } | { kind: 'ready'; value: T };

// Loads once per key (the academy). The loader is read from a ref, so a new function identity on each render never restarts it;
// a superseded or unmounted load is ignored (generation counter).
function useLoad<T>(fn: () => Promise<T>, key: string): [Load<T>, () => void] {
  const [state, setState] = useState<Load<T>>({ kind: 'loading' });
  const gen = useRef(0), latest = useRef(fn); latest.current = fn;
  const run = useCallback(() => {
    const mine = ++gen.current; setState({ kind: 'loading' });
    latest.current().then(value => { if (gen.current === mine) setState({ kind: 'ready', value }); }).catch(() => { if (gen.current === mine) setState({ kind: 'failed' }); });
  }, []);
  useEffect(() => { run(); return () => { gen.current++; }; }, [key, run]);
  return [state, run];
}

function Button({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.button, primary && s.primary]}>
    <Text style={[s.buttonText, primary && s.primaryText]}>{label}</Text></Pressable>;
}
function Head({ title, sub }: { title: string; sub?: string }) {
  return <View style={s.head}><Text accessibilityRole="header" style={s.h1}>{title}</Text>{!!sub && <Text style={s.body}>{sub}</Text>}</View>;
}
const Failed = ({ what, retry }: { what: string; retry: () => void }) => <View style={s.card}>
  <Text accessibilityRole="alert" style={s.err}>{what} could not be loaded. Nothing was changed.</Text><Button label="Try again" onPress={retry} /></View>;

const activeBatches = async (academy: string): Promise<BatchRow[]> => (await loadRoster(academy)).batches;

// V.paths: one row per batch; tapping it opens that batch's teaching path (the same editor as in Students).
export function PathsView({ academy, load = activeBatches, renderPath = (a, b) => <TeachingPathCard key={b} academy={a} batch={b} /> }: {
  academy: string; load?: (academy: string) => Promise<BatchRow[]>; renderPath?: (academy: string, batch: string) => React.ReactNode;
}) {
  const [state, retry] = useLoad(() => load(academy), academy);
  const [open, setOpen] = useState<BatchRow | null>(null);
  if (open) return <View style={s.stack}>
    <Head title="My Teaching Path" sub={open.name} />
    <Button label="All batches" onPress={() => setOpen(null)} />
    {renderPath(academy, open.id)}
  </View>;
  const batches = state.kind === 'ready' ? state.value.filter(b => !b.archived_at) : [];
  return <View style={s.stack}>
    <Head title="My Teaching Path" sub="Your own method in plain words. You do not need a written curriculum." />
    {state.kind === 'loading' && <Text style={s.body}>Loading…</Text>}
    {state.kind === 'failed' && <Failed what="Your batches" retry={retry} />}
    {state.kind === 'ready' && !batches.length && <Text style={s.body}>Create a batch first.</Text>}
    {batches.map(b => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Teaching path for ${b.name}`} onPress={() => setOpen(b)} style={s.row}>
      <Text style={s.title}>{b.name}</Text><Text style={s.body}>Open the teaching path</Text></Pressable>)}
    <Text style={s.note}>A path is optional. Attendance, fees and updates work without it.</Text>
  </View>;
}

// V.updates: the coach's updates with their state, newest first, then "Write update".
const STATE_LABEL: Record<Observation['status'], string> = { recorded: 'Recorded', draft: 'Draft' };
export function UpdatesView({ academy, timezone, onWrite, load = async (a: string) => (await listObservations(a)).observations }: {
  academy: string; timezone: string; onWrite: () => void; load?: (academy: string) => Promise<Observation[]>;
}) {
  const [state, retry] = useLoad(() => load(academy), academy);
  const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: timezone }).format(new Date(iso));
  return <View style={s.stack}>
    <Head title="Updates" sub="Drafts and recorded updates. Parents see an update only after you share it in the app." />
    {state.kind === 'loading' && <Text style={s.body}>Loading…</Text>}
    {state.kind === 'failed' && <Failed what="Updates" retry={retry} />}
    {state.kind === 'ready' && !state.value.length && <Text style={s.body}>No updates yet.</Text>}
    {state.kind === 'ready' && state.value.map(u => <View key={u.id} style={s.row}>
      <Text style={s.title} numberOfLines={1}>{u.note.trim().slice(0, 50) || 'Untitled update'}</Text>
      <Text style={s.body}>{day(u.created_at)} · {u.audience === 'student' ? 'One child' : 'Whole batch'} · {STATE_LABEL[u.status]}</Text>
    </View>)}
    <Button label="Write update" primary onPress={onWrite} />
  </View>;
}

// V.quick: "Start with one class", opened on purpose from the menu, so it shows even when the coach has classes already.
// Existing class names are read first so a duplicate name is refused; if they cannot be read, no form is shown (fail closed).
export function QuickView({ academy, timezone, onReady, load = async (a: string) => (await loadRoster(a)).batches.map(b => b.name), deps, classLengthMin, setup }: {
  academy: string; timezone: string; onReady: (classId: string) => void; load?: (academy: string) => Promise<string[]>; deps?: Deps;
  /** FB18-E: answers already given at setup; passed through so they are never asked twice. */ classLengthMin?: number; setup?: { className?: string; startTime?: string };
}) {
  const [state, retry] = useLoad(() => load(academy), academy);
  const wired = React.useMemo(() => deps ?? buildQuickStartDeps(academy, timezone, { saveBatch, saveStudent, saveClass }, () => todayInZone(timezone)), [academy, timezone, deps]);
  return <View style={s.stack}>
    {state.kind === 'loading' && <Text style={s.body}>Loading…</Text>}
    {state.kind === 'failed' && <Failed what="Your classes" retry={retry} />}
    {state.kind === 'ready' && <QuickStart deps={wired} storeKey={academy} existingClassNames={state.value} onReady={onReady} classLengthMin={classLengthMin} setup={setup} />}
    <Text style={s.note}>Ages, fees and parent details can wait.</Text>
  </View>;
}

const s = StyleSheet.create({
  stack: { gap: 8 }, head: { gap: 4, marginBottom: 4 },
  h1: { color: c.white, fontSize: 22, fontWeight: '800', letterSpacing: -.3 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' },
  body: { color: c.muted, fontSize: 12.5, lineHeight: 18 }, note: { color: c.muted, fontSize: 11.5, lineHeight: 17, marginTop: 6 }, err: { color: '#F2B8B5', fontSize: 12.5 },
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 8 },
  row: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, gap: 2 },
  button: { minHeight: v4.size.tap, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised, paddingHorizontal: 14 },
  buttonText: { color: c.white, fontSize: 13.5, fontWeight: '800' }, primary: { backgroundColor: c.white }, primaryText: { color: c.black },
});
