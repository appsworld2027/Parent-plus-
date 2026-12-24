// Onboarding v2 W3 (A10, R13, R14, R26): "Teach at another academy too? Optional." inline on Step 2, under a quiet divider.
// One field takes a link, a code, a whole WhatsApp message or an academy name. Tapping an invite first shows "Invited to {Academy} . {area}"
// with [Join academy] and "Not this one?". Nothing about an academy appears before the server says the token is valid for this account.
// Expired, used or wrong inputs are calm lines under the field, never an error screen. Continue is never blocked by this section.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { inviteService } from '../spaces/links';
import { forgetCoachInvite } from '../spaces/inviteCapture';
import { useLook } from '../ui/v6/look';
import { classifyInput, inviteCardTitle, inviteNote, lookupAcademies, previewInvite, type Lookup } from './inviteLookup';

type Client = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type LinkAcademyProps = {
  client: Client | null;
  /** A token captured before sign-up (deferred deep link, S16): its card is shown straight away. */
  initialToken?: string | null;
  linkedName: string | null;
  onLinked: (academyName: string) => void;
  onUnlinked?: () => void;
  /** Test seam: the clipboard read. Default: navigator.clipboard.readText, called only when the Paste button is tapped (S31). */
  readClipboard?: () => Promise<string>;
  debounceMs?: number;
};
type Card = { token: string; academyName: string; area: string | null };
type Shown = { k: 'none' } | { k: 'checking' } | { k: 'card'; card: Card } | { k: 'note'; message: string } | { k: 'rows'; rows: { name: string; area: string }[] } | { k: 'joining'; card: Card };
const ownOrigin = (): string | undefined => { try { return globalThis.location?.origin; } catch { return undefined; } };
const defaultRead = async (): Promise<string> => { const cb = (globalThis as { navigator?: { clipboard?: { readText?: () => Promise<string> } } }).navigator?.clipboard; if (!cb?.readText) throw new Error('no clipboard'); return cb.readText(); };

/** Everything the section does, with no look: the earlier screen below and the V6 screen (AcademyLinkV6) share it. */
export function useLinkAcademy({ client, initialToken = null, linkedName, onLinked, readClipboard = defaultRead, debounceMs = 450 }: LinkAcademyProps) {
  const { t: words } = useLook(), [text, setText] = useState('');
  const [shown, setShown] = useState<Shown>({ k: 'none' });
  const [hint, setHint] = useState('');
  const run = useRef(0);
  const opened = useRef<string | null>(null);

  async function showToken(token: string, my: number) {
    setShown({ k: 'checking' });
    const p = await previewInvite(client, token);
    if (run.current !== my) return;
    if (p.status === 'valid') setShown({ k: 'card', card: { token, academyName: p.academyName, area: p.area } });
    else setShown({ k: 'note', message: inviteNote(p.status, words) });
  }
  useEffect(() => { // the deferred deep link: the card is ready before the coach touches the field
    if (!initialToken || opened.current === initialToken || linkedName) return;
    opened.current = initialToken; void showToken(initialToken, ++run.current);
  }, [initialToken]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (opened.current && !text) return; // a prefilled card stays until the coach types or taps Not this one
    const my = ++run.current;
    const cls = classifyInput(text, ownOrigin(), words);
    if (cls.kind === 'idle') { setShown({ k: 'none' }); return; }
    if (cls.kind === 'note') { setShown({ k: 'note', message: cls.message }); return; }
    if (cls.kind === 'token') { void showToken(cls.token, my); return; }
    setShown({ k: 'none' });
    const t = setTimeout(() => { void lookupAcademies(client, cls.query).then((r: Lookup) => { if (run.current !== my) return; setShown(r.kind === 'rows' ? { k: 'rows', rows: r.rows } : r.kind === 'slow' ? { k: 'note', message: inviteNote('slow', words) } : { k: 'none' }); }); }, debounceMs);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  function edit(v: string) { opened.current = null; setHint(''); setText(v.slice(0, 2000)); }
  async function paste() {
    setHint('');
    try { const t = await readClipboard(); if (t) { edit(t); return; } setHint(words('b_academy.nothing-to-paste')); } catch { setHint(words('b_academy.paste-with-keyboard')); }
  }
  /** True once they are linked. */
  async function join(card: Card): Promise<boolean> {
    setShown({ k: 'joining', card });
    const r = await inviteService.accept(client, card.token);
    if (!r.ok) { setShown({ k: 'note', message: inviteNote('unavailable', words) }); return false; }
    forgetCoachInvite(); opened.current = null; setText(''); setShown({ k: 'none' }); onLinked(r.academyName); return true;
  }
  function notThis() { if (shown.k === 'card' || shown.k === 'joining') forgetCoachInvite(); opened.current = null; setText(''); setShown({ k: 'none' }); }

  const card = shown.k === 'card' || shown.k === 'joining' ? shown.card : null;
  return { text, shown, hint, card, edit, paste, join, notThis };
}
export function LinkAcademy(props: LinkAcademyProps) {
  const { linkedName } = props, { text, shown, hint, card, edit, paste, join, notThis } = useLinkAcademy(props);
  return <View style={s.wrap} testID="link-academy">
    <Text accessibilityRole="header" style={s.title}>Teach at another academy too? <Text style={s.opt}>Optional.</Text></Text>
    {linkedName ? <Text accessibilityLiveRegion="polite" style={s.ok}>✓ Linked to {linkedName}</Text> : <>
      <View style={s.box}>
        <TextInput accessibilityLabel="Name, code, or link" placeholder="Name, code, or link" value={text} onChangeText={edit} autoCapitalize="none" autoCorrect={false} placeholderTextColor={c.dim} style={s.input} />
        {!text && <Pressable accessibilityRole="button" accessibilityLabel="Paste" onPress={() => { void paste(); }} style={s.paste}><Text style={s.pasteText}>Paste</Text></Pressable>}
      </View>
      {!!hint && <Text accessibilityLiveRegion="polite" style={s.note}>{hint}</Text>}
      {shown.k === 'checking' && <Text accessibilityLiveRegion="polite" style={s.note}>Checking…</Text>}
      {shown.k === 'note' && <Text accessibilityLiveRegion="polite" testID="link-note" style={s.note}>{shown.message}</Text>}
      {shown.k === 'rows' && shown.rows.length > 0 && <View accessibilityRole="list" style={s.rows}>
        {shown.rows.map(r => <Text key={`${r.name}|${r.area}`} accessibilityRole="text" style={s.row}>{r.name} · {r.area}</Text>)}
        <Text style={s.note}>To join one, ask the academy for its invite link or code.</Text></View>}
      {card && <View style={s.card}>
        <Text accessibilityRole="header" style={s.cardTitle}>{inviteCardTitle(card)}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Join academy" accessibilityState={{ disabled: shown.k === 'joining', busy: shown.k === 'joining' }} disabled={shown.k === 'joining'} onPress={() => { void join(card); }} style={[s.join, shown.k === 'joining' && { opacity: 0.55 }]}><Text style={s.joinText}>{shown.k === 'joining' ? 'Joining…' : 'Join academy'}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Not this one?" onPress={notThis} style={s.not}><Text style={s.notText}>Not this one?</Text></Pressable>
      </View>}
    </>}
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 8, paddingTop: 14, marginTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
  title: { color: c.white, fontSize: 14, fontWeight: prototypeWeight(750) }, opt: { color: c.muted, fontWeight: '500' },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: 10, backgroundColor: c.raised, minHeight: 44 },
  input: { flex: 1, color: c.white, fontSize: 14, paddingVertical: 8, paddingHorizontal: 11, minHeight: 44 },
  paste: { minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' }, pasteText: { color: c.sky, fontSize: 13, fontWeight: '800' },
  note: { color: c.muted, fontSize: 12.5, lineHeight: 17 }, ok: { color: c.sky, fontSize: 13.5, fontWeight: '700' },
  rows: { gap: 6 }, row: { color: c.white, fontSize: 13.5 },
  card: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised },
  cardTitle: { color: c.white, fontSize: 14, fontWeight: '800' },
  join: { minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }, joinText: { color: c.black, fontSize: 14, fontWeight: '800' },
  not: { minHeight: 40, alignItems: 'center', justifyContent: 'center' }, notText: { color: c.muted, fontSize: 13, textDecorationLine: 'underline' },
});
