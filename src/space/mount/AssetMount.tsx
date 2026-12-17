// L13 mount 4: "Made for you to share" (V4+ prototype identity card → route 'assets'), the asset studio of lane L9
// (PRs #463/#467). Both pieces render nothing unless the shared personalisedSpace flag is on. The studio reads only the
// coach's PUBLISHED page snapshot (service.ts toAssetSnapshot); with none it says "Appears after you publish".
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { AssetSnapshot } from '../../creative';
import { AssetStudio, exportPng, saveFile } from '../../creative/ui';
import { SharingStudio } from '../../sharing/ui';
import { sharingEntitlements } from '../../sharing';
import type { CoachTheme, Language } from '../../identity';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { useSpaceFlag } from './SpaceFlag';

export const SHARE_TITLE = 'Made for you to share';
export const SHARE_SUBTITLE = 'Cards, QR, brochure and WhatsApp images';
export type AssetData = { snapshot: AssetSnapshot | null; learnerTokens: string[]; theme: CoachTheme; language?: Language };

// Owner and admin only: an academy-employed coach does not publish the page or its assets (16.10, D-V4P-L10-01).
export function SpaceShareEntry({ role, onOpen }: { role: 'owner' | 'admin' | 'coach'; onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled || !sharingEntitlements(role).identityAssets) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={SHARE_TITLE} onPress={onOpen} style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}>
    <View style={s.grow}><Text style={s.title}>{SHARE_TITLE}</Text><Text style={s.sub}>{SHARE_SUBTITLE}</Text></View>
    <Text style={s.chev}>›</Text>
  </Pressable>;
}

type HostProps = { load: () => Promise<AssetData>; pageOrigin: string; onPublish: () => void; role: 'owner' | 'admin' | 'coach' };
export function AssetHost(props: HostProps) {
  const flag = useSpaceFlag();
  const { role, ...rest } = props;
  return flag.ready && flag.enabled && sharingEntitlements(role).identityAssets ? <AssetLive {...rest} role={role as 'owner' | 'admin'} /> : null; // academy coaches never reach it (16.10)
}

function AssetLive({ load, pageOrigin, onPublish, role }: Omit<HostProps, 'role'> & { role: 'owner' | 'admin' }) {
  const [data, setData] = useState<AssetData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true; setFailed(false);
    load().then(d => { if (live) setData(d); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) return <View style={s.page}>
    <Text accessibilityRole="alert" style={s.err}>Could not load this right now.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => setAttempt(n => n + 1)} style={s.btn}><Text style={s.btnText}>Try again</Text></Pressable>
  </View>;
  if (!data) return <View style={s.page}><Text accessibilityLiveRegion="polite" style={s.sub}>Loading…</Text></View>;
  // Mount 6c (9.11-9.13): the share message sits under the images, from the same PUBLISHED snapshot. Roster tokens guard it like the images.
  const share = data.snapshot ? { published: true, url: data.snapshot.url, coachName: data.snapshot.coachName, subject: data.snapshot.activity, version: data.snapshot.version } : null;
  return <>
    <AssetStudio enabled snapshot={data.snapshot} theme={data.theme} learnerTokens={data.learnerTokens} pageOrigin={pageOrigin} language={data.language}
      onPublish={onPublish} exporter={exportPng} onDownload={f => { saveFile(f); }} />
    {share && <SharingStudio prefs={{ space: true }} role={role} snapshot={share} learnerNames={data.learnerTokens} title="Share a message" />}
  </>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.raised },
  grow: { flex: 1, gap: 2 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  chev: { color: c.muted, fontSize: 20, fontWeight: '700' },
  page: { gap: 12, padding: 16 }, err: { color: c.rose, fontSize: 14, lineHeight: 20 },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  btnText: { color: c.black, fontWeight: '800' },
});
