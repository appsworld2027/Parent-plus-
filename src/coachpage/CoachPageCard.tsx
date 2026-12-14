import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { PAGE_FIELDS, emptyValues, publishBlockers, shareMessage, validatePage, type PageValues } from './page';
import { PublishRefused, loadChildNames, loadMyPage, publishPage, removedFromPage, savePage, saveSharedPage, sharedUrl, unpublishPage, type MyPage } from './service';

function Button({ label, onPress, disabled, secondary }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[s.button, secondary && s.secondary, disabled && s.disabled]}><Text style={[s.buttonLabel, secondary && s.secondaryLabel]}>{label}</Text></Pressable>;
}
// previewRequest: a counter from the parent screen (My Class Page "Preview as a parent"); any value above 0 opens the preview.
export function CoachPageCard({ onOpenProfile, initial, previewRequest = 0 }: { onOpenProfile: () => void; initial?: MyPage; previewRequest?: number }) {
  const [page, setPage] = useState<MyPage | null>(initial ?? null), [values, setValues] = useState<PageValues>(initial?.values ?? emptyValues()), [errors, setErrors] = useState<Partial<Record<keyof PageValues, string>>>({});
  const [loadError, setLoadError] = useState(''), [note, setNote] = useState<{ text: string; ok: boolean }>({ text: '', ok: true }), [busy, setBusy] = useState(false), [preview, setPreview] = useState(previewRequest > 0), lock = useRef(false);
  const setMessage = (text: string, ok = false) => setNote({ text, ok }), message = note.text;
  useEffect(() => { if (initial) return; let alive = true; loadMyPage().then(p => { if (alive) { setPage(p); setValues(p.values); } }).catch(() => { if (alive) setLoadError('Your coach page could not load. Check your connection and reopen this tab.'); }); return () => { alive = false; }; }, []);
  useEffect(() => { if (previewRequest > 0) setPreview(true); }, [previewRequest]);
  const checked = useRef(false);
  useEffect(() => {
    if (initial || !page || page.status !== 'shared' || checked.current) return; checked.current = true; let alive = true;
    loadChildNames().then(roster => { if (alive && Object.keys(validatePage(page.values, roster)).length) setMessage("Your shared page now contains a child's name, an address, a phone number or an email. Edit it or stop sharing.", false); })
      .catch(() => { if (alive) setMessage('We could not re-check your shared page against your roster. Open this screen again to retry.', false); });
    return () => { alive = false; };
  }, [page?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!page) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Coach page for parents</Text><Text style={s.hint}>{loadError || 'Loading your coach page…'}</Text></View>;
  const shared = page.status === 'shared', saved = PAGE_FIELDS.every(f => page.values[f.key].trim() === values[f.key].trim());
  async function guarded(work: () => Promise<void>, failure: string) {
    if (lock.current) return; lock.current = true; setBusy(true); setMessage('');
    try { await work(); } catch { setMessage(failure); } finally { lock.current = false; setBusy(false); }
  }
  const names = async () => { try { return await loadChildNames(); } catch { setMessage('We could not check the names on your roster, so nothing was saved. Try again.'); return null; } };
  const saveNow = () => void guarded(async () => {
    const roster = await names(); if (!roster) return; const found = validatePage(values, roster); setErrors(found); if (Object.keys(found).length) return;
    // W3.0: on a shared page the save goes through the validated publish step; if the server refuses, the draft is kept and parents keep the last shared version.
    try { const next = shared ? await saveSharedPage(values) : await savePage(values); setPage(next); setValues(next.values); setMessage(shared ? 'Changes saved. The page parents see is updated.' : 'Draft saved. Nothing is shared yet.', true); }
    catch (e) { if (!(e instanceof PublishRefused)) throw e; setErrors(e.fieldErrors as Partial<Record<keyof PageValues, string>>); setPage(await loadMyPage()); setMessage('Your changes are saved as a draft. Parents still see the last shared version. Fix the fields marked below, then save again.'); }
  }, 'Your page was not saved. Your entries are still here; try again.');
  const publishNow = () => void guarded(async () => {
    const roster = await names(); if (!roster) return; const blockers = publishBlockers(page.eligible ? 'verified' : 'pending', values, roster, saved);
    if (blockers.length) { setMessage(blockers[0] === 'Get verified first' ? 'Get verified first, then you can share a page. You can preview now.' : `Before sharing: ${blockers.join(', ')}.`); return; }
    try { const next = await publishPage(); setPage(next); setPreview(false); setMessage('Your page is shared. Anyone with the link can read it.', true); }
    catch (e) { if (!(e instanceof PublishRefused)) throw e; setErrors(e.fieldErrors as Partial<Record<keyof PageValues, string>>); setMessage('Your page was not shared. Fix the fields marked below.'); }
  }, 'Your page was not shared. Try again.');
  const unpublishNow = () => void guarded(async () => { const next = await unpublishPage(); setPage(next); setMessage('Your page is off. The old link no longer works.', true); }, 'Your page was not changed. Try again.');
  const url = page.token ? sharedUrl(page.token) : '';
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Coach page for parents</Text>
    <Text testID="coach-page-status" style={s.status}>{shared ? 'Shared by link' : 'Off'}</Text>
    {/* QA-DEF-2406: "Off until…" only while not shared; the verification reason only while not verified (no requirement ids in coach copy). */}
    <Text style={s.hint}>{shared ? '' : 'Off until you share it. '}Parents who get your link see only what is below. Never add children's names or a street address.</Text>
    {!page.eligible ? <><Text style={s.strong}>Get verified first</Text><Text testID="class-page-reason" style={s.hint}>Sharing needs a checked profile. You can preview now.</Text><Button label="Go to Profile" onPress={onOpenProfile} /></> : null}
    {PAGE_FIELDS.map(f => <View key={f.key} style={s.field}><Text style={s.label}>{f.label}</Text>
      <TextInput accessibilityLabel={f.label} multiline={f.multiline} value={values[f.key]} maxLength={f.key === 'about' ? 600 : 120} onChangeText={t => setValues(cur => ({ ...cur, [f.key]: t }))} style={s.input} />
      <Text style={s.hint}>{f.hint}</Text>{!!errors[f.key] && <Text style={s.error}>{errors[f.key]}</Text>}</View>)}
    <Button label={shared ? 'Save changes' : 'Save draft'} disabled={busy} onPress={saveNow} />
    <Button label={preview ? 'Hide preview' : 'Preview what parents see'} secondary onPress={() => setPreview(p => !p)} />
    {preview && <View testID="coach-page-preview" style={s.preview}><Text style={s.strong}>{values.activity || 'Activity'}</Text><Text style={s.body}>{values.about}</Text><Text style={s.hint}>{[values.age_group, values.area, values.price_note].filter(Boolean).join(' · ')}</Text><Text style={s.hint}>Preview only. Nothing is public.</Text></View>}
    {shared ? <>
      <Text selectable testID="coach-page-link" style={s.body}>{url}</Text>
      <Button label="Share link" secondary onPress={() => void Share.share({ message: shareMessage('', values.activity, url) }).catch(() => setMessage('Sharing is not available here. Copy the link above.'))} />
      <Button label="Stop sharing" secondary disabled={busy} onPress={unpublishNow} />
    </> : <Button label="Share page by link" disabled={busy} onPress={publishNow} />}
    {!!page.removed?.length && <View testID="coach-page-removed" style={s.preview}><Text style={s.strong}>Removed from your page</Text>{removedFromPage(page.removed).map(line => <Text key={line} style={s.hint}>{line}</Text>)}<Text style={s.hint}>Parents no longer see these. Edit them and save to share again.</Text></View>}
    {!!message && <Text testID="coach-page-message" accessibilityRole="alert" accessibilityLiveRegion="polite" style={note.ok ? s.hint : s.error}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 18, padding: 18, gap: 12, borderWidth: 1, borderColor: c.border }, title: { fontSize: 18, fontWeight: '700', color: c.text },
  status: { fontSize: 15, fontWeight: '700', color: c.sky }, field: { gap: 6 }, label: { fontSize: 12.5, fontWeight: '600', color: c.muted }, hint: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  strong: { fontSize: 14, fontWeight: '700', color: c.text }, body: { fontSize: 13.5, lineHeight: 19, color: c.text }, error: { fontSize: 12.5, color: c.rose },
  preview: { gap: 6, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.outline },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.outline },
  disabled: { opacity: 0.5 }, buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black }, secondaryLabel: { color: c.text },
});
