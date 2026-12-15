// Coach FAQ editor "Your answers for parents" (W3.3 slice 2; 10.08). Reference: V4+ prototype route 'faqEdit'.
// Presentation only: data through useFaqAnswers → service (RPCs of candidate 1840); checks in editor.ts and on the server.
// Shown only when the personalisedSpace flag is on (src/space); otherwise renders nothing and V4 is unchanged.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { useTheme } from '../ui/coachTheme';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { useFaqAnswers } from './useFaqAnswers';
import type { FaqRpcClient } from './service';
import type { EditableIntent } from './types';

export type FaqEditorProps = { client: FaqRpcClient; defaultBring?: string; onTryFaq?: () => void; enabled?: boolean };
const FIELDS: [EditableIntent, string][] = [['fees', 'Fees'], ['seats', 'Seats'], ['bring', 'What to bring']];
const LABEL: Record<EditableIntent, string> = { fees: 'Fees', seats: 'Seats', bring: 'What to bring' };

export function FaqEditor(props: FaqEditorProps) {
  if (!(props.enabled ?? personalisedSpaceEnabled({ env: spaceEnv() }))) return null;
  return <Editor {...props} />;
}

function Editor({ client, defaultBring, onTryFaq }: FaqEditorProps) {
  const c = useTheme();
  const { mine, values, setValue, errors, message, loadError, busy, save } = useFaqAnswers(client);
  const btn = (label: string, onPress: () => void, primary = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: busy }} disabled={busy && primary} onPress={onPress}
      style={[s.btn, primary ? { backgroundColor: c.text } : { borderColor: c.outline, borderWidth: 1 }]}>
      <Text style={[s.btnText, { color: primary ? c.background : c.text }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={s.wrap}>
      <Text accessibilityRole="header" style={[s.h1, { color: c.text }]}>Your answers for parents</Text>
      {!!loadError && <Text accessibilityRole="alert" style={[s.err, { color: c.rose }]}>{loadError}</Text>}
      {mine && <>
        <Text style={[s.p, { color: c.muted }]}>
          Parents’ questions are matched to these answers. Empty answers say “not added yet”. {mine.pagePublished
            ? 'Saving publishes them with your page, after every answer is checked.' : 'They reach parents when you publish your page.'}
        </Text>
        {mine.removed.length > 0 && (
          <View style={[s.card, { borderColor: c.sun }]}>
            <Text style={[s.h3, { color: c.text }]}>Removed from your page</Text>
            {mine.removed.map(r => <Text key={r.intent} style={{ color: c.text }}>{`${LABEL[r.intent]}: ${r.reason}`}</Text>)}
            <Text style={{ color: c.muted }}>Edit and publish again to restore these.</Text>
          </View>
        )}
        {FIELDS.map(([k, label]) => (
          <View key={k} style={s.field}>
            <Text style={{ color: c.text }}>{label}</Text>
            <TextInput accessibilityLabel={label} multiline value={values[k]} onChangeText={v => setValue(k, v)} maxLength={300}
              placeholder={k === 'bring' && defaultBring ? defaultBring : 'Leave empty to keep private'} placeholderTextColor={c.muted}
              style={[s.input, { borderColor: errors[k] ? c.rose : c.outline, color: c.text }]} />
            {!!errors[k] && <Text accessibilityRole="alert" style={[s.err, { color: c.rose }]}>{errors[k]}</Text>}
            {mine.pagePublished && (mine.drafts[k] ?? '') !== (mine.published[k] ?? '') && <Text style={[s.small, { color: c.muted }]}>Not on your page yet</Text>}
          </View>
        ))}
        {!!message && <Text accessibilityLiveRegion="polite" aria-live="polite" style={{ color: c.text }}>{message}</Text>}
        {btn(mine.pagePublished ? 'Save & publish answers' : 'Save answers (draft)', save, true)}
      </>}
      {onTryFaq && btn('Try the parent FAQ', onTryFaq)}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 12, padding: 18 },
  h1: { fontSize: 24, fontWeight: '700' },
  h3: { fontSize: 16, fontWeight: '700' },
  p: { fontSize: 15, lineHeight: 22 },
  field: { gap: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 10, minHeight: 44 },
  err: { fontSize: 14 },
  small: { fontSize: 13 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 4 },
  btn: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontWeight: '600' },
});
