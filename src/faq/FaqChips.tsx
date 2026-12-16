// Public FAQ chips for the coach's page (W3.3; 10.04 default chips, 10.06 answers, 10.07 missing → "Ask the coach").
// Reference: V4+ prototype public page chips and route 'faq' ("Ask about classes"). Presentation only: answers come from the
// pure engine over the PUBLISHED facts the page passes in (MODULE-CONTRACTS 5.2); no data access here.
// Shown only when the personalisedSpace flag is on (src/space); otherwise renders nothing and V4 is unchanged.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { useTheme } from '../ui/coachTheme';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { answer, ask, DEFAULT_CHIPS, NOT_PUBLISHED_TEXT } from './compose';
import { matchIntent, QUESTION_MAX } from './match';
import type { FaqAnswer, FaqFacts, FaqRoute, Intent } from './types';

// onAsk (10.14 page counters): the matched intent of a tap or typed question, never the visitor's text.
export type FaqChipsProps = { facts: FaqFacts; onRoute?: (route: FaqRoute) => void; onAsk?: (intent: Intent | null) => void; showQuestionBox?: boolean; enabled?: boolean };
const ROUTE_LABEL: Record<FaqRoute, string> = { askCoach: 'Ask the coach', expressInterest: 'Express interest' };

export function FaqChips({ facts, onRoute, onAsk, showQuestionBox = false, enabled }: FaqChipsProps) {
  const c = useTheme();
  const [picked, setPicked] = useState<Intent | null>(null);
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<FaqAnswer | null>(null);
  if (!(enabled ?? personalisedSpaceEnabled({ env: spaceEnv() }))) return null;
  if (!facts.published) return <Text style={[s.line, { color: c.muted }]}>{NOT_PUBLISHED_TEXT}</Text>;
  const choose = (i: Intent) => { setPicked(i); setReply(answer(i, facts)); onAsk?.(i); };
  const submit = () => { if (!question.trim()) return; setPicked(null); setReply(ask(question, facts)); onAsk?.(matchIntent(question)); };
  const btn = (label: string, onPress: () => void, primary = false) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={[s.btn, primary ? { backgroundColor: c.text } : { borderColor: c.outline, borderWidth: 1 }]}>
      <Text style={[s.btnText, { color: primary ? c.background : c.text }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={s.wrap}>
      <View style={s.chips}>
        {DEFAULT_CHIPS.map(ch => { const on = picked === ch.intent; return (
          // react-native-web ignores accessibilityState, so the pressed state is also given as aria-pressed.
          <Pressable key={ch.intent} accessibilityRole="button" accessibilityLabel={ch.label} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => choose(ch.intent)}
            style={[s.chip, { borderColor: c.outline }, on && { backgroundColor: c.text, borderColor: c.text }]}>
            <Text style={[s.chipText, { color: on ? c.background : c.text }]}>{ch.label}</Text>
          </Pressable>); })}
      </View>
      {showQuestionBox && (
        <View style={s.ask}>
          <Text style={{ color: c.text }}>Your question</Text>
          <TextInput accessibilityLabel="Your question" maxLength={QUESTION_MAX} placeholder="Ask in your own words" placeholderTextColor={c.muted} value={question} onChangeText={setQuestion}
            onSubmitEditing={submit} style={[s.input, { borderColor: c.outline, color: c.text }]} />
          {btn('Ask', submit, true)}
        </View>
      )}
      {reply && (
        <View accessibilityLiveRegion="polite" aria-live="polite" style={[s.card, { backgroundColor: c.surface, borderColor: c.outline }]}>
          <Text style={[s.line, { color: c.text }]}>{reply.text}</Text>
          {reply.route && onRoute && btn(ROUTE_LABEL[reply.route], () => onRoute(reply.route!))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderWidth: 1, borderRadius: 22, paddingHorizontal: 14, justifyContent: 'center' },
  chipText: { fontSize: 15 },
  ask: { gap: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, minHeight: 44 },
  btn: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  btnText: { fontSize: 15, fontWeight: '600' },
  card: { borderWidth: 1, borderRadius: 18, padding: 14 },
  line: { fontSize: 15, lineHeight: 22 },
});
