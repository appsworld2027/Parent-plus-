// The one button that lets sound out, with the sentence that says so. They are one part, so the button never stands without it.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Tap } from '../core/types';
import { pressed, type Press } from './tap';

/** `goesTo`: the services by name. `busy`: something is being sent. */
export function SendPiece({ goesTo, busy, onTap, ...piece }: Press & { goesTo: string[]; busy: boolean; onTap(tap: Tap): void }) {
  const off = busy || !piece.engines.length;
  return <View style={s.box}>
    <Text style={s.warn}>This piece leaves your phone</Text>
    <Text style={s.text}>{piece.engines.length ? `${Math.round(piece.to - piece.from)} seconds of sound go to: ${goesTo.join(', ')}. No names go along. Nothing else of the class is sent.` : 'No cloud engine can take this piece just now. Nothing is sent.'}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Send this piece" accessibilityHint="This piece leaves your phone" accessibilityState={{ disabled: off }} disabled={off} style={[s.button, off && s.off]}
      onPress={() => { const tap = off ? null : pressed(piece); if (tap) onTap(tap); }}>
      <Text style={s.label}>{busy ? 'Sending…' : 'Send this piece'}</Text>
    </Pressable>
  </View>;
}
const s = StyleSheet.create({
  box: { borderWidth: 2, borderColor: '#FFB454', borderRadius: 14, padding: 12, gap: 8 }, warn: { color: '#FFB454', fontSize: 16, fontWeight: '700' }, text: { color: '#F9FBFD', fontSize: 14, lineHeight: 20 },
  button: { minHeight: 48, borderRadius: 14, backgroundColor: '#FFB454', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }, off: { opacity: 0.45 }, label: { color: '#102030', fontSize: 16, fontWeight: '700' },
});
