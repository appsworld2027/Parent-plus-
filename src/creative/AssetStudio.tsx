// "Made for you to share" asset studio (W3.5; requirements 9.01–9.04, 9.07–9.10, 9.14, 16.05, 16.06, 16.08).
// Reference: V4+ prototype routes 'assets' and 'qr'. Shown only when the personalisedSpace flag is on (the caller passes
// personalisedSpaceEnabled(...) as `enabled`); otherwise renders nothing and V4 is unchanged.
// Presentation only: every rule lives in the engine (./index). Reads only the published snapshot it is given.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Text } from '../ui/Typography';
import type { CoachTheme } from '../identity';
import { isStale, pageQr, qrPng, renderAsset, safePageUrl, TEMPLATES, type AssetSnapshot, type RenderedAsset } from './index';

export type ExportResult = { ok: true; blob: Blob } | { ok: false; reason: 'unsupported' | 'failed' };
export type Exporter = (svg: string, size: { w: number; h: number }) => Promise<ExportResult>;
export type AssetStudioProps = {
  enabled: boolean; snapshot: AssetSnapshot | null; theme: CoachTheme;
  // Required (QA #463): the roster's learner names (empty when there are none) and the app's own origin for the page link.
  learnerTokens: string[]; pageOrigin: string;
  onPublish?: () => void; exporter?: Exporter; onDownload?: (file: { name: string; blob: Blob }) => void;
};

type Generated = { ok: true; assets: RenderedAsset[] } | { ok: false; reason: string };
function renderAll(snap: AssetSnapshot | null, theme: CoachTheme, learnerTokens: string[], pageOrigin: string): Generated {
  const assets: RenderedAsset[] = [];
  for (const t of TEMPLATES) { const r = renderAsset(t.kind, snap, theme, { learnerTokens, pageOrigin }); if (!r.ok) return { ok: false, reason: r.reason }; assets.push(r.asset); }
  return { ok: true, assets };
}
const FIX: Record<string, string> = {
  missing_name: 'Add the name parents should see, then publish again.',
  unsafe_text: 'A public field names a child or shows contact details. Edit your page and publish again.',
  unsafe_link: 'Images and the QR can only point to your published page. Publish your page again from this app.',
  no_roster: 'Your learner list could not be loaded, so nothing was made. Try again in a moment.',
};
const fileName = (label: string) => `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;

const Btn = ({ label, text, onPress, theme, primary }: { label: string; text: string; onPress: () => void; theme: CoachTheme; primary?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} aria-label={label} onPress={onPress}
    style={[s.btn, primary ? { backgroundColor: theme.accent } : { borderColor: theme.accent, borderWidth: 1 }]}>
    <Text style={[s.btnText, { color: primary ? theme.onAccent : theme.text }]}>{text}</Text>
  </Pressable>
);

export function AssetStudio({ enabled, snapshot, theme, learnerTokens, pageOrigin, onPublish, exporter, onDownload }: AssetStudioProps) {
  const current = renderAll(snapshot, theme, learnerTokens, pageOrigin);
  const [made, setMade] = useState<RenderedAsset[] | null>(() => (current.ok ? current.assets : null));
  const [note, setNote] = useState<string | null>(null);
  // First publish after opening the studio: make the assets once; later edits only flag them (9.14).
  useEffect(() => { if (!made && current.ok) setMade(current.assets); }, [made, current.ok]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!enabled) return null;
  const c = { color: theme.text }, m = { color: theme.muted };

  if (!current.ok && current.reason === 'not_published') return (
    <View style={[s.wrap, { backgroundColor: theme.base }]} accessibilityLabel="Made for you to share">
      <Text accessibilityRole="header" style={[s.h1, c]}>Made for you to share</Text>
      <View style={[s.card, { backgroundColor: theme.surface }]}>
        <Text style={[s.h2, c]}>Appears after you publish</Text>
        <Text style={m}>A QR always points to your live page. Cards and pictures are made from your published page.</Text>
      </View>
      {onPublish && <Btn label="Publish my page" text="Publish my page" onPress={onPublish} theme={theme} primary />}
    </View>
  );
  if (!current.ok) return (
    <View style={[s.wrap, { backgroundColor: theme.base }]}>
      <Text accessibilityRole="header" style={[s.h1, c]}>Made for you to share</Text>
      <View style={[s.card, { backgroundColor: theme.surface }]} accessibilityRole="alert">
        <Text style={[s.h2, c]}>{current.reason === 'unsafe_link' ? 'Your page link could not be checked' : 'Your page needs a change before images can be made'}</Text>
        <Text style={m}>{FIX[current.reason] ?? FIX.unsafe_text}</Text>
      </View>
    </View>
  );

  const assets = made ?? current.assets;
  const stale = assets.some(a => isStale(a, snapshot));
  const qr = pageQr(snapshot, 'branded', theme, pageOrigin, 220);
  const pageUrl = snapshot ? safePageUrl(snapshot.url, pageOrigin) : null;
  const download = async (label: string, run: () => Promise<ExportResult>) => {
    setNote(null);
    const r = await run();
    if (r.ok) onDownload?.({ name: fileName(label), blob: r.blob }); else setNote('Download is not available on this device yet.');
  };
  // QA #463 M3: images made from an older published version are never shown or downloadable; only Regenerate brings them back.
  const tiles = stale ? [] : TEMPLATES.map((t, i) => ({ label: t.label, svg: assets[i].svg, w: t.width, h: t.height,
    run: () => (exporter ? exporter(assets[i].svg, { w: t.width, h: t.height }) : Promise.resolve<ExportResult>({ ok: false, reason: 'unsupported' })) }));
  if (qr.ok && pageUrl) tiles.push({ label: 'QR code', svg: qr.svg, w: 220, h: 220,
    run: async () => ({ ok: true, blob: new Blob([qrPng(pageUrl, 'branded', theme, 8) as BlobPart], { type: 'image/png' }) }) });

  return (
    <View style={[s.wrap, { backgroundColor: theme.base }]}>
      <Text accessibilityRole="header" style={[s.h1, c]}>Made for you to share</Text>
      {stale && (
        <View style={[s.card, { backgroundColor: theme.surface, borderColor: theme.accent, borderWidth: 1 }]} accessibilityRole="alert">
          <Text style={[s.h2, c]}>Update available</Text>
          <Text style={m}>You changed your profile. Regenerate to refresh. Images you already shared will not change; your page link always shows the latest.</Text>
          <Btn label="Regenerate all" text="Regenerate all" onPress={() => setMade(current.assets)} theme={theme} primary />
        </View>
      )}
      <View style={s.grid}>
        {tiles.map(t => (
          <View key={t.label} style={[s.tile, { backgroundColor: theme.surface }]}>
            <Text style={[s.h3, c]}>{t.label}</Text>
            <SvgXml xml={t.svg} width={140} height={Math.round((140 * t.h) / t.w)} accessibilityLabel={`${t.label} preview`} />
            <Btn label={`Download ${t.label}`} text="Download" onPress={() => { void download(t.label, t.run); }} theme={theme} />
          </View>
        ))}
      </View>
      {note && <Text accessibilityRole="alert" style={[s.note, c]}>{note}</Text>}
      <Text style={[s.note, m]}>A personal WhatsApp account is enough. You set pictures and pin messages yourself.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  h1: { fontSize: 22, fontWeight: '700' },
  h2: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  h3: { fontSize: 15, fontWeight: '600' },
  card: { borderRadius: 14, padding: 14, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { borderRadius: 14, padding: 12, gap: 8, width: 164, alignItems: 'center' },
  btn: { minHeight: 44, minWidth: 44, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 14 },
});
