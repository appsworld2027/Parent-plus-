// V4+ Feedback studio (W4 lane L11; requirements 14.02 quick chips, 14.03 session prompts, 15.03 preconfigured workspace,
// 14.04 assistant inside the coach's draft). Prototype route 'feedback': "Make progress visible.", For, Feedback draft,
// chips, "Prepare from my note", "Review before sharing". Behind the personalisedSpace flag (off → renders nothing).
// Privacy (A8): the draft is per child; it is saved as a V4 observation draft (onSaveDraft → saveObservation 'draft') and
// approved in Review. Nothing is sent from this screen. Changing the child, words or areas clears a prepared draft.
import React, { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ExpertisePack } from '../curriculum';
import type { SessionPlan } from '../teaching';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { feedbackWorkspace } from './chips';
import type { ObservationDraft } from './model';
import { prepareFeedback, SAVE_FAILED, toObservationDraft, type StudioStudent } from './ui';

export type FeedbackStudioProps = {
  flag?: SpaceFlagInput; pack: ExpertisePack; approvedPlan?: SessionPlan | null; students: StudioStudent[];
  /** Every child the coach teaches (whole academy), for the other-child name check (A8). Defaults to `students`. The For
   *  choices stay `students` (this class); a note must not name a child from any class (P147 HIGH on #476). */
  roster?: StudioStudent[];
  batchId: string; sessionId?: string; makeId: () => string; onSaveDraft: (draft: ObservationDraft) => Promise<void>;
  /** Family cards below the draft; a function receives the chosen child (the parent preview follows the For choice). */
  children?: ReactNode | ((student: StudioStudent) => ReactNode);
};
type Prepared = ReturnType<typeof prepareFeedback> & { studentId: string };

const Btn = ({ label, text, onPress, on, primary, disabled }: { label: string; text: string; onPress: () => void; on?: boolean; primary?: boolean; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on, disabled: !!disabled }} aria-pressed={on === undefined ? undefined : on}
    disabled={disabled} onPress={onPress} style={[s.btn, on && s.on, primary && s.primary, disabled && s.disabled]}>
    <Text style={on || primary ? s.onText : s.btnText}>{text}</Text>
  </Pressable>;

export function FeedbackStudio({ flag, pack, approvedPlan, students, roster, batchId, sessionId, makeId, onSaveDraft, children }: FeedbackStudioProps) {
  const enabled = personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null });
  const ws = useMemo(() => feedbackWorkspace(pack, approvedPlan), [pack, approvedPlan]);
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [chosen, setChosen] = useState<string[]>([]);
  const [words, setWords] = useState('');
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  if (!enabled) return null;
  const student = students.find(x => x.id === studentId) ?? students[0];
  const reset = () => { setPrepared(null); setState('idle'); };
  if (!student) return <View style={s.wrap}>
    <Text style={s.eyebrow}>Feedback</Text>
    <View style={s.card}><Text accessibilityRole="header" style={s.h3}>Start with a student</Text><Text style={s.body}>Add a student to prepare individual feedback</Text></View>
  </View>;
  const ready = prepared && prepared.studentId === student.id && prepared.canSave ? prepared : null;
  const save = async () => {
    if (!ready) return;
    setState('saving');
    try {
      await onSaveDraft(toObservationDraft({ id: makeId(), batch: batchId, session: sessionId ?? '', studentId: student.id, note: ready.draft.note }));
      setState('saved');
    } catch { setState('failed'); }
  };
  return <View style={s.wrap}>
    <Text style={s.eyebrow}>Feedback</Text>
    <Text accessibilityRole="header" style={s.h1}>Make progress visible.</Text>
    <Text style={s.label}>For</Text>
    <View style={s.row}>{students.map(x => <Btn key={x.id} label={`For ${x.name}`} text={x.name} on={x.id === student.id} onPress={() => { setStudentId(x.id); reset(); }} />)}</View>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.h3}>Prompts for this class</Text>
      {ws.fromPlan ? <Text style={s.small}>From your approved plan</Text> : null}
      {ws.prompts.map(p => <Text key={p} style={s.body}>{p}</Text>)}
    </View>
    <Text style={s.label}>Feedback draft</Text>
    <TextInput accessibilityLabel="Feedback draft" placeholder="Write a helpful observation from this class." multiline value={words} maxLength={1000}
      onChangeText={v => { setWords(v); reset(); }} style={s.input} placeholderTextColor={c.muted} />
    <Text style={s.label}>Quick areas</Text>
    <View style={s.row}>{ws.chips.map(chip => <Btn key={chip} label={`Area: ${chip}`} text={chip} on={chosen.includes(chip)}
      onPress={() => { setChosen(cur => cur.includes(chip) ? cur.filter(x => x !== chip) : [...cur, chip]); reset(); }} />)}</View>
    <Btn label="Prepare from my note" text="Prepare from my note" onPress={() => { setState('idle');
      setPrepared({ ...prepareFeedback({ chips: ws.chips, chosen, words, student, others: roster ?? students }), studentId: student.id }); }} />
    {prepared && prepared.studentId === student.id && prepared.message ? <Text accessibilityRole="alert" style={s.body}>{prepared.message}</Text> : null}
    {ready ? <View style={s.card}>
      <Text style={s.eyebrow}>DRAFT · NEEDS YOUR APPROVAL</Text>
      {ready.draft.note.split('\n').map((line, i) => <Text key={`${i}-${line}`} style={s.body}>{line}</Text>)}
      <Text style={s.small}>{`Only ${student.name}'s family sees this, in the app, after you approve it.`}</Text>
      {state === 'saved' ? <Text accessibilityLiveRegion="polite" aria-live="polite" style={s.body}>{`Saved as a draft. Approve it in Review before it reaches ${student.name}'s family.`}</Text>
        : <Btn label={`Review before sharing: ${student.name}`} text={state === 'saving' ? 'Saving…' : 'Review before sharing'} primary disabled={state === 'saving'} onPress={() => { void save(); }} />}
      {state === 'failed' ? <Text accessibilityRole="alert" style={s.body}>{SAVE_FAILED}</Text> : null}
    </View> : null}
    {typeof children === 'function' ? children(student) : children}
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12, padding: 16 },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6, color: c.muted },
  h1: { fontSize: 27, fontWeight: '800', color: c.text }, h3: { fontSize: 15, fontWeight: '800', color: c.text },
  label: { fontSize: 13, fontWeight: '700', color: c.text }, body: { fontSize: 14, lineHeight: 20, color: c.text }, small: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  card: { gap: 8, padding: 14, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { minHeight: 96, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline, backgroundColor: c.raised, fontSize: 14, textAlignVertical: 'top' },
  btn: { minHeight: 44, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14, backgroundColor: c.raised, borderWidth: 1, borderColor: c.outline, justifyContent: 'center' },
  on: { backgroundColor: c.sun, borderColor: c.sun }, primary: { backgroundColor: c.sun, borderColor: c.sun }, disabled: { opacity: 0.6 },
  btnText: { fontSize: 13.5, fontWeight: '800', color: c.text }, onText: { fontSize: 13.5, fontWeight: '800', color: '#102030' },
});
