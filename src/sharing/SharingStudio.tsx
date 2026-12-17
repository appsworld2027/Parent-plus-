import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { tr, type Language } from '../identity';
import { DraftNotice } from '../ui/DraftNotice';
import type { PackCode } from '../curriculum';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { assetFor, copyLink, runShare, SHARE_FORMATS, shareAllowed, sharingEntitlements, shareText, type ShareCaps, type ShareFormat, type ShareLang, type ShareRole, type ShareSnapshot } from './index';

// Sharing studio (V4+ W3.7, lane L10; prototype screens "Made for you to share" and "Share message"). Reads only the published
// snapshot passed in by the host; never the draft. Share messages carry the page link and public text only (A8).
type Props = { prefs?: { space?: unknown } | null; role: ShareRole | null; snapshot: ShareSnapshot | null; learnerNames: string[];
  caps?: ShareCaps; title?: string;
  /** Language of the studio's own words (the coach's saved language). The message language is chosen with the radio below. Default English. */
  language?: Language;
  /** G+5: the coach's subject; a pack still awaiting a qualified-coach review shows a non-blocking draft notice. */
  packCode?: PackCode };

// Browser capabilities for runShare; each is present only where the device supports it.
function browserCaps(): ShareCaps {
  const nav = (globalThis as { navigator?: { share?: (d: unknown) => Promise<void>; clipboard?: { writeText?: (t: string) => Promise<void> } } }).navigator;
  const doc = (globalThis as { document?: Document }).document;
  return {
    share: nav?.share ? p => nav.share!(p) : undefined,
    copy: nav?.clipboard?.writeText ? t => nav.clipboard!.writeText!(t) : undefined,
    download: doc && typeof URL !== 'undefined' && URL.createObjectURL ? async (name, text) => {
      const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click();
    } : undefined,
  };
}

// One choice among several is a radio group (QA P145 on #462): role radio with aria-checked, not tabs (there are no tab panels).
// Error text on the dark card surface (#132231): #B3261E was about 2.3:1; this light red is above 4.5:1 (checked in the test).
export const SHARE_ERROR_COLOR = '#FFB4AB';

const Btn = ({ label, text, onPress, soft, selected, role = 'button' }: { label: string; text?: string; onPress: () => void; soft?: boolean; selected?: boolean; role?: 'button' | 'radio' }) =>
  <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={role === 'radio' ? { checked: !!selected } : undefined} aria-checked={role === 'radio' ? !!selected : undefined}
    onPress={onPress} style={[s.btn, soft && s.soft, selected && s.selected]}><Text style={soft && !selected ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;

export function SharingStudio({ prefs, role, snapshot, learnerNames, caps, title, language = 'en', packCode }: Props) {
  const t = (k: Parameters<typeof tr>[0]) => tr(k, language), heading = title ?? t('share.heading');
  const [format, setFormat] = useState<ShareFormat>('page'), [lang, setLang] = useState<ShareLang>('en');
  const [failed, setFailed] = useState<string | null>(null), [note, setNote] = useState('');
  if (!personalisedSpaceEnabled({ env: spaceEnv(), prefs })) return null;
  const ent = sharingEntitlements(role);
  if (!ent.identityAssets) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>{t('share.academyTitle')}</Text>
    <Text style={s.small}>{t('share.academyNote')}</Text></View>;
  const snap = snapshot ?? { published: false, url: null, coachName: '', subject: '' };
  const msg = shareText(snap, format, lang, learnerNames), asset = assetFor(format), device = caps ?? browserCaps();
  async function share() {
    if (!msg.ok || !snap.url || !shareAllowed('public')) return; setNote('');
    const r = await runShare(device, { text: msg.text, url: snap.url, title: tr('share.pageInvite', lang) });
    if (r.ok) { setFailed(null); if (r.via !== 'cancelled') setNote(r.via === 'download' ? t('share.downloaded') : t('share.shared')); } else setFailed(r.reason);
  }
  async function copy() { if (!snap.url) return; const r = await copyLink(device, snap.url); setNote(r.ok ? t('share.linkCopied') : r.reason); }
  return <View style={s.card}>
    <DraftNotice packCode={packCode} language={language} />
    <Text accessibilityRole="header" style={s.title}>{heading}</Text>
    <Text style={s.small}>{t('share.format')}</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('share.format')} style={s.row}>{SHARE_FORMATS.map(f => <Btn key={f} role="radio" label={`${t('share.format')}: ${t(`share.format.${f}` as Parameters<typeof tr>[0])}`} text={t(`share.format.${f}` as Parameters<typeof tr>[0])} soft selected={f === format} onPress={() => { setFormat(f); setFailed(null); setNote(''); }} />)}</View>
    <Text style={s.small}>{t('share.language')}</Text>
    <View accessibilityRole="radiogroup" accessibilityLabel={t('share.language')} style={s.row}>{([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([k, name]) => <Btn key={k} role="radio" label={`${t('share.language')}: ${name}`} text={name} soft selected={k === lang} onPress={() => setLang(k)} />)}</View>
    {asset.kind === 'image' && <Text style={s.small}>{asset.note}</Text>}
    {msg.ok ? <>
      <View style={s.msg}><Text style={s.body}>{msg.text}</Text></View>
      <Text style={s.small}>{t('share.noChildNames')}</Text>
      <Text style={s.small}>{t('share.sheetHint')}</Text>
      <Btn label={t('share.shareMessage')} onPress={() => { void share(); }} />
      <Btn label={t('share.copyLink')} soft onPress={() => { void copy(); }} />
    </> : <Text accessibilityRole="alert" style={s.err}>{msg.reason}</Text>}
    {!!failed && <><Text accessibilityRole="alert" style={s.err}>{failed}</Text><Btn label={t('share.tryAgain')} onPress={() => { void share(); }} /></>}
    {!!note && <Text accessibilityRole="alert" style={s.body}>{note}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12, gap: 8 }, title: { color: c.text, fontWeight: '700', fontSize: 18 },
  small: { color: c.text, fontSize: 13 }, body: { color: c.text }, err: { color: SHARE_ERROR_COLOR }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  msg: { borderWidth: 1, borderColor: c.text, borderRadius: 12, padding: 12 },
  btn: { backgroundColor: c.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.surface, fontWeight: '700' },
  soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' }, selected: { backgroundColor: c.text } });
