import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { getPack } from '../curriculum';
import { derivePersona, loadPersona, type PersonaClient } from '../persona';
import { draftFromPersona } from '../space';
import { useSpaceFlag } from '../space/mount';
import { PageEditorV2 } from './PageEditorV2';
import { CoachPhotoPicker, reencodeJpeg } from '../creative/ui';
import { loadRoster } from '../roster/service';
import { loadPath, type KV } from '../teachingpath/store';
import { roadmapForPage, type RoadmapEntry } from './roadmapThemes';
import { themeFor } from '../identity';
import { pickPhotoBytes } from './pickPhoto';
import { loadMyPageV2, loadProfileName, pagePhotoUrl, removePagePhoto, saveEditor, savePagePhoto, type MyPageV2 } from './editorService';
import { seedValues, type EditorCtx } from './pageEditor';
import { shareMessage, type PageValues } from './page';
import { PublishRefused, loadChildNames, publishPage, removedFromPage, sharedUrl, unpublishPage } from './service';
import type { PageV2Values } from './pageV2';

// 8.01 / 8.10 / 8.11: the V4+ page editor on My Class Page. Renders nothing unless the personalisedSpace flag is on (V4 CoachPageCard stays as is).
type Loaded = { roadmap: RoadmapEntry[]; my: MyPageV2; roster: string[]; ctx: EditorCtx; seeded: (keyof PageValues)[]; v1: PageValues };
// 8.06: approved themes live on the device per class (device storage loads on first use, like the photo picker); any failure just means no roadmap button (never blocks the editor).
const loadRoadmap = (academy?: string): Promise<RoadmapEntry[]> => academy ? Promise.all([loadRoster(academy), import('../deviceStorage')]).then(([r, d]) => roadmapForPage(r.batches, b => loadPath(d.deviceStorage as KV, academy, b))).catch(() => []) : Promise.resolve([]);
async function loadAll(academy?: string): Promise<Loaded> {
  if (!supabase) throw new Error('Client unavailable');
  const [my, roster, user] = await Promise.all([loadMyPageV2(), loadChildNames(), supabase.auth.getUser()]);
  const uid = user.data.user?.id, profileName = uid ? await loadProfileName(supabase as unknown as Parameters<typeof loadProfileName>[0], uid) : null, base = { batches: [] as { id: string; name: string; archived_at: string | null }[] };
  const persona = uid ? (await loadPersona(supabase as unknown as PersonaClient, uid, base).catch(() => null))?.persona ?? null : null;
  const derived = persona ?? derivePersona(base), pack = getPack(derived.primary);
  // 8.01: the pack and persona suggest the empty fields only; nothing the coach wrote is replaced.
  const seeded = seedValues(my.v1, draftFromPersona(derived, pack));
  const [photoUrl, roadmap] = await Promise.all([pagePhotoUrl(my.photoPath).catch(() => null), loadRoadmap(academy)]);
  return { roadmap, my, roster, seeded: seeded.prefilled, v1: seeded.values, ctx: { coachName: profileName ?? derived.displayName, themeKey: derived.themeKey, pack: pack.code, photoUrl, timings: [] } };
}
export function PageEditorHost({ academy }: { academy?: string } = {}) {
  const flag = useSpaceFlag();
  const [data, setData] = useState<Loaded | null>(null), [error, setError] = useState(''), [msg, setMsg] = useState<{ text: string; ok: boolean }>({ text: '', ok: true }), [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const on = flag.ready && flag.enabled;
  useEffect(() => { if (!on) return; let alive = true; loadAll(academy).then(d => { if (alive) setData(d); }).catch(() => { if (alive) setError('Your page editor could not load. Check your connection and reopen this tab.'); }); return () => { alive = false; }; }, [on, academy]);
  const onSave = useCallback(async (v1: PageValues, v2: PageV2Values) => {
    if (!data) return;
    try { const my = await saveEditor(v1, v2, data.my.status === 'shared'); setServerErrors({}); setData({ ...data, my, v1: my.v1 }); setMsg({ text: data.my.status === 'shared' ? 'Changes saved. The page parents see is updated.' : 'Draft saved. Nothing is shared yet.', ok: true }); }
    catch (e) { if (e instanceof PublishRefused) { setServerErrors(e.fieldErrors); setMsg({ text: 'Your changes are saved as a draft. Parents still see the last shared version. Fix the fields marked below.', ok: false }); setData({ ...data, my: await loadMyPageV2() }); } else throw e; }
  }, [data]);
  // 8.08: after a photo is saved or removed, re-read the page so the preview shows exactly what parents will see.
  const refreshPhoto = useCallback(async () => { const my = await loadMyPageV2(); const url = await pagePhotoUrl(my.photoPath).catch(() => null); setData(d => d && { ...d, my, ctx: { ...d.ctx, photoUrl: url } }); }, []);
  if (!on) return null;
  if (!data) return <View style={s.card}><Text style={s.hint}>{error || 'Loading your page editor…'}</Text></View>;
  const { my } = data, shared = my.status === 'shared', url = my.token ? sharedUrl(my.token) : '';
  const run = async (work: () => Promise<MyPageV2 | null>, ok: string) => { try { const next = await work(); if (next) setData({ ...data, my: next }); setMsg({ text: ok, ok: true }); } catch { setMsg({ text: 'Your page was not changed. Try again.', ok: false }); } };
  return <View testID="page-editor-host" style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Coach page for parents</Text>
    <Text testID="coach-page-status" style={s.status}>{shared ? 'Shared by link' : 'Off'}{my.unpublishedChanges ? ' · unpublished changes' : ''}</Text>
    <PageEditorV2 initial={{ v1: data.v1, v2: my.v2 }} roster={data.roster} ctx={data.ctx} onSave={onSave} prefilled={data.seeded} shared={shared} serverErrors={serverErrors} roadmap={data.roadmap} />
    <CoachPhotoPicker enabled reencode={reencodeJpeg} hasPhoto={!!my.photoPath} theme={themeFor(data.ctx.themeKey ? { themeKey: data.ctx.themeKey } : null)} pickFile={pickPhotoBytes}
      savePhoto={async (p, nc) => { const r = await savePagePhoto(p, nc); if (r.ok) await refreshPhoto().catch(() => undefined); return r; }}
      removePhoto={async () => { const r = await removePagePhoto(); if (r.ok) await refreshPhoto().catch(() => undefined); return r; }} />
    {!my.eligible && <Text style={s.hint}>Sharing needs a checked profile. You can edit and preview now.</Text>}
    {shared ? <>
      <Text selectable testID="coach-page-link" style={s.body}>{url}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Share link" onPress={() => void Share.share({ message: shareMessage('', data.v1.activity, url) }).catch(() => setMsg({ text: 'Sharing is not available here. Copy the link above.', ok: false }))}><Text style={s.link}>Share link</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Stop sharing" onPress={() => void run(async () => { await unpublishPage(); return loadMyPageV2(); }, 'Your page is off. The old link no longer works.')}><Text style={s.link}>Stop sharing</Text></Pressable>
    </> : my.eligible && <Pressable accessibilityRole="button" accessibilityLabel="Share page by link" onPress={() => void run(async () => { await publishPage(); return loadMyPageV2(); }, 'Your page is shared. Anyone with the link can read it.')} style={s.button}><Text style={s.buttonLabel}>Share page by link</Text></Pressable>}
    {!!my.removed.length && <View testID="coach-page-removed"><Text style={s.title}>Removed from your page</Text>{removedFromPage(my.removed).map(l => <Text key={l} style={s.hint}>{l}</Text>)}<Text style={s.hint}>Parents no longer see these. Edit them and save to share again.</Text></View>}
    {!!msg.text && <Text testID="page-editor-message" accessibilityRole="alert" accessibilityLiveRegion="polite" style={msg.ok ? s.hint : s.error}>{msg.text}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 18, padding: 18, gap: 12, borderWidth: 1, borderColor: c.border }, title: { fontSize: 18, fontWeight: '700', color: c.text },
  status: { fontSize: 15, fontWeight: '700', color: c.sky }, hint: { fontSize: 12.5, lineHeight: 18, color: c.muted }, error: { fontSize: 12.5, color: c.rose }, body: { fontSize: 13.5, color: c.text }, link: { fontSize: 13.5, fontWeight: '600', color: c.sky, paddingVertical: 6 },
  button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }, buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black } });
