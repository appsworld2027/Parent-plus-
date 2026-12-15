// W4 Growth simulator (requirements 7.01–7.08; V4+ prototype route 'simulator', "Imagine your possibilities"). An
// illustrative scenario calculator: every figure comes from simulate/compareFees/formatINR; the screen shows its inputs,
// says which come from the coach's records and which are assumptions (7.07), and always shows the "illustrative" label and
// the footer (never income or profit). Saved scenarios go through the scenario service (7.08, owner-only table); without a
// signed-in client nothing pretends to save. Behind the personalisedSpace flag (`enabled`); off renders nothing.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { deleteScenario, listScenarios, saveScenario, type SavedScenario, type ScenarioClient } from './service';
import { compareFees, formatINR, SIM_LIMITS, simulate } from './simulator';
import type { CurrentSetup, SimKey } from './types';
import { Body, Button, Card, Eyebrow, Field, Heading } from './Parts';

export type SimulatorProps = { enabled: boolean; setup: CurrentSetup; theme: CoachTheme; client?: ScenarioClient | null };
type Key = 'batches' | 'studentsPerBatch' | 'feePerMonth';
const INPUTS: { key: Key; label: string; fewer: string; more: string; step: number }[] = [
  { key: 'batches', label: 'Batches', fewer: 'Fewer batches', more: 'More batches', step: 1 },
  { key: 'studentsPerBatch', label: 'Learners per batch', fewer: 'Fewer learners per batch', more: 'More learners per batch', step: 1 },
  { key: 'feePerMonth', label: 'Monthly fee per learner (₹)', fewer: 'Lower fee', more: 'Higher fee', step: 100 },
];
const RANGE: Record<SimKey, string> = {
  batches: `batches ${SIM_LIMITS.batches.join('–')}`, studentsPerBatch: `learners per batch ${SIM_LIMITS.studentsPerBatch.join('–')}`,
  feePerMonth: `monthly fee ${formatINR(SIM_LIMITS.feePerMonth[0])}–${formatINR(SIM_LIMITS.feePerMonth[1])}`,
  weeklyMinutesPerBatch: `weekly minutes per batch ${SIM_LIMITS.weeklyMinutesPerBatch.join('–')}`,
};
// QA #475 (b): only plain decimal digits are numbers (Number() would read "0x10" as 16 and "1e3" as 1000); anything else is NaN,
// which the engine clamps to the lower limit and names as adjusted.
const DIGITS = /^[0-9]{1,9}$/;
const num = (v: string) => (DIGITS.test(v) ? Number(v) : Number.NaN);
const feeDefaults = (fee: number) => [fee, fee + 500, Math.max(0, fee - 500)].map(String);
type List = { status: 'loading' | 'ok' | 'error'; scenarios: SavedScenario[]; error?: string };

export function Simulator({ enabled, setup, theme, client }: SimulatorProps) {
  const a = setup.assumptions;
  const [raw, setRaw] = useState<Record<Key, string>>({ batches: String(a.batches), studentsPerBatch: String(a.studentsPerBatch), feePerMonth: String(a.feePerMonth) });
  const [weekly, setWeekly] = useState(a.weeklyMinutesPerBatch);
  const [changed, setChanged] = useState<Key[]>([]);
  const [fees, setFees] = useState<string[]>(feeDefaults(a.feePerMonth));
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [list, setList] = useState<List>({ status: 'loading', scenarios: [] });
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false); // QA #475 (a): a second tap while a save is running does nothing

  const input = useMemo(() => ({ batches: num(raw.batches), studentsPerBatch: num(raw.studentsPerBatch), feePerMonth: num(raw.feePerMonth), weeklyMinutesPerBatch: weekly }), [raw, weekly]);
  const r = useMemo(() => simulate(input), [input]);
  const feeRows = useMemo(() => compareFees(input, fees.map(num)).rows, [input, fees]);

  const reload = useCallback(async () => {
    if (!client) return;
    const res = await listScenarios(client);
    setList(res.ok ? { status: 'ok', scenarios: res.scenarios } : { status: 'error', scenarios: [], error: res.error });
  }, [client]);
  useEffect(() => { if (enabled) void reload(); }, [enabled, reload]);
  if (!enabled) return null;

  const set = (key: Key, v: string) => { setRaw(p => ({ ...p, [key]: v })); setChanged(p => p.includes(key) ? p : [...p, key]); };
  const step = (key: Key, by: number) => set(key, String(r[key] + by));
  const source = (key: Key) => changed.includes(key) ? 'Changed by you' : setup.source[key] === 'your data' ? 'From your data' : 'Assumption';
  const save = async () => {
    if (!client || inFlight.current) return;
    inFlight.current = true; setSaving(true);
    try {
    const res = await saveScenario(client, { name, batches: r.batches, studentsPerBatch: r.studentsPerBatch, feePerMonth: r.feePerMonth, weeklyMinutesPerBatch: weekly }, fees.map(num));
    setMessage(res.ok ? 'Scenario saved.' : res.error ?? 'This scenario could not be saved. Please try again.');
    if (res.ok) { setName(''); await reload(); }
    } finally { inFlight.current = false; setSaving(false); }
  };
  const use = (s: SavedScenario) => {
    setRaw({ batches: String(s.input.batches), studentsPerBatch: String(s.input.studentsPerBatch), feePerMonth: String(s.input.feePerMonth) });
    setWeekly(s.input.weeklyMinutesPerBatch); setChanged(['batches', 'studentsPerBatch', 'feePerMonth']);
    const f = s.compareFees.map(String); setFees([...f, ...feeDefaults(s.input.feePerMonth)].slice(0, 3));
    setMessage(`Showing ${s.name}.`);
  };
  const remove = async (s: SavedScenario) => {
    const res = await deleteScenario(client!, s.id);
    setMessage(res.ok ? `${s.name} deleted.` : res.error ?? 'This scenario could not be deleted.');
    await reload();
  };

  return <View accessibilityLabel="Growth simulator" style={{ paddingHorizontal: v4.space.gutter, paddingBottom: 24 }}>
    <Heading theme={theme} size={20}>Imagine your possibilities</Heading>
    <View aria-live="polite">
      <Card theme={theme} raised>
        <Eyebrow theme={theme}>ILLUSTRATIVE MONTHLY REVENUE</Eyebrow>
        <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 30, fontWeight: '800' }}>{formatINR(r.monthly)}</Text>
        <Body theme={theme}>{`${r.enrolments} potential enrolments · ${formatINR(r.annual)} a year`}</Body>
        {r.monthlyHours > 0 ? <Body theme={theme}>{`${r.monthlyHours} scheduled teaching hours a month`}</Body> : null}
        <Body theme={theme}>{r.perHour !== null ? `About ${formatINR(r.perHour)} gross per scheduled teaching hour.` : 'Add class times to see a per-hour figure.'}</Body>
        <Body theme={theme}>{r.plusOneBatch !== null ? `One more batch: +${formatINR(r.plusOneBatch)} a month.` : `You are at the ${SIM_LIMITS.batches[1]}-batch limit.`}</Body>
      </Card>
    </View>

    <Card theme={theme}>
      <Body theme={theme}>{setup.note}</Body>
      {INPUTS.map(i => <View key={i.key} style={{ gap: 6, marginTop: 6 }}>
        <Body theme={theme} strong>{`${i.label} · ${r[i.key]} · ${source(i.key)}`}</Body>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Button theme={theme} quiet label={i.fewer} text="−" disabled={r[i.key] <= SIM_LIMITS[i.key][0]} onPress={() => step(i.key, -i.step)} />
          <Field theme={theme} numeric label={i.label} value={raw[i.key]} onChange={v => set(i.key, v)} />
          <Button theme={theme} quiet label={i.more} text="+" disabled={r[i.key] >= SIM_LIMITS[i.key][1]} onPress={() => step(i.key, i.step)} />
        </View>
      </View>)}
      {INPUTS.some(i => !DIGITS.test(raw[i.key])) ? <Body theme={theme}>Use whole numbers (digits only).</Body> : null}
      {r.adjusted.length ? <Body theme={theme}>{`Adjusted to the allowed range: ${r.adjusted.map(k => RANGE[k]).join('; ')}.`}</Body> : null}
    </Card>

    <Card theme={theme}>
      <Heading theme={theme}>Compare fees</Heading>
      {fees.map((f, idx) => <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Field theme={theme} numeric label={`Fee option ${idx + 1}`} value={f} onChange={v => setFees(p => p.map((x, j) => j === idx ? v : x))} />
        <View style={{ flex: 1 }}><Body theme={theme}>{feeRows[idx] ? `${formatINR(feeRows[idx].fee)} a month → ${formatINR(feeRows[idx].monthly)} gross a month${feeRows[idx].adjusted ? ' (adjusted to the allowed range)' : ''}` : ''}</Body></View>
      </View>)}
    </Card>

    <Card theme={theme}>
      <Heading theme={theme}>Saved scenarios</Heading>
      {client ? <>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}><Field theme={theme} label="Scenario name" value={name} onChange={setName} /></View>
          <Button theme={theme} label="Save this scenario" text={saving ? 'Saving…' : undefined} disabled={saving} onPress={() => void save()} />
        </View>
        {list.status === 'loading' ? <Body theme={theme}>Loading saved scenarios…</Body>
          : list.status === 'error' ? <View style={{ gap: 6 }}>
              <Body theme={theme}>{list.error}</Body>
              <View style={{ alignSelf: 'flex-start' }}><Button theme={theme} quiet label="Try loading saved scenarios again" text="Try again" onPress={() => { setList({ status: 'loading', scenarios: [] }); void reload(); }} /></View>
            </View>
          : !list.scenarios.length ? <Body theme={theme}>No saved scenarios yet.</Body>
          : list.scenarios.map(s => <View key={s.id} style={{ gap: 6, marginTop: 6 }}>
              <Body theme={theme} strong>{`${s.name} · ${s.input.batches} batches · ${s.input.studentsPerBatch} learners · ${formatINR(s.input.feePerMonth)}`}</Body>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button theme={theme} quiet label={`Use scenario ${s.name}`} text="Use" onPress={() => use(s)} />
                <Button theme={theme} quiet label={`Delete scenario ${s.name}`} text="Delete" onPress={() => void remove(s)} />
              </View>
            </View>)}
      </> : <Body theme={theme}>Sign in to save scenarios.</Body>}
      <View aria-live="polite">{message ? <Body theme={theme} strong>{message}</Body> : null}</View>
    </Card>

    <Body theme={theme}>{r.footer}</Body>
  </View>;
}
