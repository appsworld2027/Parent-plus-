// Coach photo upload (D-V4P-13, founder 14 Dec 2026: the coach's own photo may appear on public assets, children's photos never;
// the "no children in this photo" confirmation is required; illustrations stay the default). Lane L9 owns this UI; #488 owns
// the storage call: the mounting screen passes uploadPagePhoto(photo, noChildren) from src/coachpage/service.ts as savePhoto (it puts
// the file in the coach's opaque folder of the private coach-photos bucket; the server refuses a photo without the confirmation).
// Presentation only: the photo rules live in ./photo (format check, metadata stripping, path); file picking and saving are
// passed in by the screen that mounts this (no Supabase import here, rule 6). Shown only when personalisedSpace is on.
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import type { CoachTheme } from '../identity';
import { canSavePhoto, preparePhoto, uploadBytes, type PhotoMime, type PreparedPhoto } from './index';
import { base64 } from './photo';

type Done = { ok: true } | { ok: false; message: string };
export type CoachPhotoPickerProps = {
  enabled: boolean; hasPhoto: boolean; theme: CoachTheme;
  pickFile: () => Promise<Uint8Array | null>;
  // Same shape as #488's uploadPagePhoto(photo: StrippedPhoto, noChildren); the service picks the folder and file name.
  savePhoto: (photo: { bytes: Uint8Array; mime: PhotoMime; ext: PreparedPhoto['ext'] }, noChildren: true) => Promise<Done>;
  removePhoto: () => Promise<Done>;
  // 16.06: turns a progressive JPEG into a plain one on the device (reencodeJpeg); null means it could not. Optional.
  reencode?: (bytes: Uint8Array) => Promise<Uint8Array | null>;
};
// Preview transform for each EXIF orientation (same meaning as ./photo ORIENT). CSS applies the list right to left, so for 5 and 7
// the turn happens first and the flip after it (QA #489: 5 = transpose, 7 = transverse).
type T = { rotate: string } | { scaleX: number } | { scaleY: number };
const TURN: Record<number, T[]> = { 2: [{ scaleX: -1 }], 3: [{ rotate: '180deg' }], 4: [{ scaleY: -1 }], 5: [{ scaleX: -1 }, { rotate: '90deg' }], 6: [{ rotate: '90deg' }], 7: [{ scaleX: -1 }, { rotate: '270deg' }], 8: [{ rotate: '270deg' }] };
const PICK_ERROR = { unsupported: 'Choose a JPEG, PNG or WebP photo.', too_large: 'This photo is larger than 2 MB. Choose a smaller one.', corrupt: 'This photo could not be read. Choose another one.',
  progressive: 'This JPEG is saved in a format we cannot check yet. Take a new photo with your camera, or choose a PNG.' } as const;

export function CoachPhotoPicker({ enabled, hasPhoto, theme, pickFile, savePhoto, removePhoto, reencode }: CoachPhotoPickerProps) {
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [noChildren, setNoChildren] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState(hasPhoto);
  if (!enabled) return null;
  const canSave = canSavePhoto(photo, noChildren);
  const c = { color: theme.text }, m = { color: theme.muted };

  const choose = async () => {
    setNote(null); setNoChildren(false); // each photo is confirmed on its own
    const bytes = await pickFile();
    if (!bytes) return;
    let r = preparePhoto(bytes);
    if (!r.ok && r.reason === 'progressive' && reencode) { // the re-encoded copy is checked again like any other photo
      const plain = await reencode(bytes).catch(() => null);
      if (plain) r = preparePhoto(plain);
    }
    if (!r.ok) { setPhoto(null); setNote(PICK_ERROR[r.reason]); return; }
    setPhoto(r.photo);
  };
  const save = async () => {
    if (!photo || !canSavePhoto(photo, noChildren)) return;
    const r = await savePhoto({ bytes: uploadBytes(photo), mime: photo.mime, ext: photo.ext }, true);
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
      <View testID="photo-confirm-row" style={s.row}>
        {photo && (
          // QA #489 M3: the coach sees the exact photo next to the tick (turned upright for a phone portrait).
          <Image accessibilityLabel="Preview of your chosen photo" aria-label="Preview of your chosen photo" source={{ uri: `data:${photo.mime};base64,${base64(photo.bytes)}` }}
            style={[s.preview, { borderColor: theme.accent }, TURN[photo.orientation] ? { transform: TURN[photo.orientation] } : null]} />
        )}
      <Pressable accessibilityRole="checkbox" accessibilityLabel="There are no children in this photo" aria-label="There are no children in this photo"
        aria-checked={noChildren} accessibilityState={{ checked: noChildren }} onPress={() => setNoChildren(v => !v)} style={s.check}
        {...({ onKeyDown: (e: { nativeEvent?: { key?: string }; key?: string; preventDefault?: () => void }) => { // Space toggles a checkbox (WAI-ARIA)
          if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); setNoChildren(v => !v); } } } as object)}>
        <View style={[s.box, { borderColor: theme.accent, backgroundColor: noChildren ? theme.accent : 'transparent' }]}>
          {noChildren && <Text style={{ color: theme.onAccent, fontWeight: '700' }}>✓</Text>}
        </View>
        <Text style={[s.btnText, c]}>There are no children in this photo</Text>
      </Pressable>
      </View>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  preview: { width: 72, height: 72, borderRadius: 36, borderWidth: 2 },
  check: { flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 14 },
});
