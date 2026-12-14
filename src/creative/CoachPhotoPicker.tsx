// Coach photo upload (D-V4P-13, founder 14 Dec 2026: the coach's own photo may appear on public assets, children's photos never;
// the "no children in this photo" confirmation is required; illustrations stay the default). Lane L9 owns this UI; #488 owns
// the storage call (setPagePhoto(path, noChildren), bucket coach-photos) and the server refuses a photo without the confirmation.
// Presentation only: the photo rules live in ./photo (format check, metadata stripping, path); file picking and saving are
// passed in by the screen that mounts this (no Supabase import here, rule 6). Shown only when personalisedSpace is on.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import type { CoachTheme } from '../identity';
import { photoPath, preparePhoto, type PhotoMime, type PreparedPhoto } from './index';

type Done = { ok: true } | { ok: false; message: string };
export type CoachPhotoPickerProps = {
  enabled: boolean; userId: string; hasPhoto: boolean; theme: CoachTheme;
  pickFile: () => Promise<Uint8Array | null>;
  savePhoto: (path: string, bytes: Uint8Array, mime: PhotoMime, noChildren: true) => Promise<Done>;
  removePhoto: () => Promise<Done>;
};
const PICK_ERROR = { unsupported: 'Choose a JPEG, PNG or WebP photo.', too_large: 'This photo is larger than 5 MB. Choose a smaller one.', corrupt: 'This photo could not be read. Choose another one.' } as const;

export function CoachPhotoPicker({ enabled, userId, hasPhoto, theme, pickFile, savePhoto, removePhoto }: CoachPhotoPickerProps) {
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [noChildren, setNoChildren] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState(hasPhoto);
  if (!enabled) return null;
  const canSave = !!photo && noChildren;
  const c = { color: theme.text }, m = { color: theme.muted };

  const choose = async () => {
    setNote(null); setNoChildren(false); // each photo is confirmed on its own
    const bytes = await pickFile();
    if (!bytes) return;
    const r = preparePhoto(bytes);
    if (!r.ok) { setPhoto(null); setNote(PICK_ERROR[r.reason]); return; }
    setPhoto(r.photo);
  };
  const save = async () => {
    if (!photo || !noChildren) return;
    const path = photoPath(userId, photo);
    if (!path) { setNote('Your account could not be checked. Sign in again and retry.'); return; }
    const r = await savePhoto(path, photo.bytes, photo.mime, true);
    if (!r.ok) { setNote(r.message); return; }
    setSaved(true); setPhoto(null); setNoChildren(false);
    setNote('Your photo is saved. It shows on your card, WhatsApp picture, poster and brochure.');
  };
  const remove = async () => {
    const r = await removePhoto();
    if (!r.ok) { setNote(r.message); return; }
    setSaved(false); setNote('Photo removed. Your images use illustrations again.');
  };

  return (
    <View style={[s.card, { backgroundColor: theme.surface }]}>
      <Text accessibilityRole="header" style={[s.h2, c]}>Your photo (optional)</Text>
      <Text style={m}>Only a photo of you. Never a photo with children in it.</Text>
      <Text style={m}>{saved ? 'Your photo shows on your card, WhatsApp picture, poster and brochure.' : 'Your images use illustrations until you add a photo.'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose photo" aria-label="Choose photo" onPress={() => { void choose(); }}
        style={[s.btn, { borderColor: theme.accent, borderWidth: 1 }]}><Text style={[s.btnText, c]}>{photo ? 'Choose another photo' : 'Choose photo'}</Text></Pressable>
      {photo && <Text style={m}>Photo ready ({photo.width} × {photo.height}). Location and camera details were removed.</Text>}
      <Pressable accessibilityRole="checkbox" accessibilityLabel="There are no children in this photo" aria-label="There are no children in this photo"
        aria-checked={noChildren} accessibilityState={{ checked: noChildren }} onPress={() => setNoChildren(v => !v)} style={s.check}>
        <View style={[s.box, { borderColor: theme.accent, backgroundColor: noChildren ? theme.accent : 'transparent' }]}>
          {noChildren && <Text style={{ color: theme.onAccent, fontWeight: '700' }}>✓</Text>}
        </View>
        <Text style={[s.btnText, c]}>There are no children in this photo</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Save photo" aria-label="Save photo" disabled={!canSave} accessibilityState={{ disabled: !canSave }}
        onPress={() => { if (canSave) void save(); }} style={[s.btn, { backgroundColor: canSave ? theme.accent : theme.raised }]}>
        <Text style={[s.btnText, { color: canSave ? theme.onAccent : theme.muted }]}>Save photo</Text>
      </Pressable>
      {saved && (
        <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" aria-label="Remove photo" onPress={() => { void remove(); }}
          style={[s.btn, { borderColor: theme.muted, borderWidth: 1 }]}><Text style={[s.btnText, c]}>Remove photo</Text></Pressable>
      )}
      {note && <Text accessibilityRole="alert" style={[s.note, c]}>{note}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 14, padding: 14, gap: 10 },
  h2: { fontSize: 17, fontWeight: '700' },
  btn: { minHeight: 44, minWidth: 44, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 15, fontWeight: '600' },
  check: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 14 },
});
