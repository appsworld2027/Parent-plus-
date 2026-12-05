import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { discardVoiceNote } from './service';

// G2 fix 3: a failed draft is never a dead end. The recording is kept on purpose (so nothing has to be said again); the tutor can
// make the draft again or delete the recording, which removes it from storage (discard_voice_note queues the blob for the sweep).
export function DraftFailed({ noteId, message, onRetry, onDiscarded, discard = discardVoiceNote }: {
  noteId: string; message: string; onRetry: (noteId: string) => void; onDiscarded: () => void; discard?: (noteId: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function remove() {
    if (busy) return;
    setBusy(true); setError('');
    try { await discard(noteId); if (mounted.current) onDiscarded(); }
    catch (e) { if (mounted.current) setError(e instanceof Error && e.message ? e.message : 'Could not delete the recording. Try again.'); }
    finally { if (mounted.current) setBusy(false); }
  }
  return <View style={s.box}>
    <Text accessibilityRole="alert" style={s.body}>{message}</Text>
    <Text style={s.body}>We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Try again" disabled={busy} onPress={() => onRetry(noteId)} style={[s.button, busy && s.off]}><Text style={s.buttonText}>Try again</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Delete this recording" disabled={busy} onPress={() => { void remove(); }} style={s.link}><Text style={s.linkText}>Delete this recording</Text></Pressable>
    {!!error && <Text accessibilityRole="alert" style={s.body}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 10 }, body: { color: c.muted, fontSize: 13, lineHeight: 20 },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 13.5, color: c.black, fontWeight: '800' }, link: { minHeight: 44, justifyContent: 'center' }, linkText: { color: c.white, fontSize: 13, textDecorationLine: 'underline' }, off: { opacity: 0.5 },
});
