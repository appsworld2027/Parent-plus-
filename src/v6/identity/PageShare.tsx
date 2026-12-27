// V6-SCR-56 Share your page (CHG-19): the QR code, three ways to post that are also their own previews, the link. The app opens what the coach taps; it never posts or sends (V6-R-67).
import React, { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { Btn, T, useRoom } from '../../ui/v6/kit';
import { Between, Card, LinkCard, Quiet, Space, Title } from '../../ui/v6/parts';
import { useStill } from '../../ui/v6/still';
import { useLook, useShell } from '../shell';
import { copy, pageGone } from './actions';
import { openPageIn } from './channels';
import { giveLink } from './give';
import { Preview, Sign, type App } from './channelsArt';
import { SmallCode, useCode } from './Code';
import { IdentityPage, useFile } from './parts';
import type { Facts } from './useFacts';
import type { Identity } from './useIdentity';

const APPS = ['whatsapp', 'instagram', 'facebook'] as const satisfies readonly App[];
function Share({ data, facts }: { data: Identity; facts: Facts }) {
  const { t, c } = useLook(), room = useRoom('100%') /* very large words: the pictures stand under each other */, { go, tab, toast } = useShell(), code = useCode(data), { make, drawing } = useFile(data, facts, 'story'), still = useStill(), lock = useRef(false), host = data.origin.replace(/^https?:\/\//, '');
  /** Nothing can be shared without a live page. */
  const live = () => { if (!data.url) { toast(t('share.publish-first')); go('page'); } return data.url; };
  const closed = () => { toast(t('share.publish-first')); go('page'); };
  const press = async (app: App) => {
    const url = live(); if (!url || lock.current) return; lock.current = true; const here = still();
    try {
      if (app === 'instagram') { const out = make('story') /* in the tap: Safari */, gone = pageGone(url); if (await out === 'saved') await copy(url); if (await gone && here()) closed(); return; } // the coach picks Instagram in the phone's own sheet; without one the picture is saved and the link copied
      const did = await openPageIn(app, { url, origin: data.origin, names: data.names, ownAddress: data.my.ownAddress }, t, () => pageGone(url)); if (!here()) return; if (did === 'closed') return closed();
      if (did !== 'shared') toast(t(did === 'failed' ? 'share.copy-failed' : did === 'copied' ? 'pubshare.link-copied-instead' : did === 'opened-copied' ? 'pubshare.facebook-copied' : app === 'whatsapp' ? 'pubshare.whatsapp-opens' : 'pubshare.facebook-opens'));
    } finally { lock.current = false; }
  };
  const copyIt = async () => { const url = live(); if (!url) return; const here = still(), did = await giveLink(url, t('share.page-invite')); if (did === 'closed') { if (here()) closed(); } else if (did !== 'shared') toast(t(did === 'copied' ? 'share.link-copied' : 'share.copy-failed')); };
  return <>
    {drawing}
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12 }}>
      <SmallCode code={code.ok ? code.svg : null} /><View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 60, minWidth: 0, ...(room.flexBasis ? { flexBasis: '45%' } : room) }}><Title>{t('pubshare.scan')}</Title><Quiet style={{ marginTop: 3 }}>{t('pubshare.show-or-print')}</Quiet></View>
      <Btn small title={t('pubshare.open-qr')} onPress={() => go('qr')} style={{ alignSelf: 'center' }} /></Card>
    <View style={{ marginTop: 12 }}><Title>{t('pubshare.how')}</Title></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 10 }}>{APPS.map(app => <Pressable key={app} accessibilityRole="button" accessibilityLabel={t('pubshare.share-on', { app: t(`pubshare.${app}`) })} onPress={() => { void press(app); }}
      style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, ...room, height: 232, borderRadius: 20, borderWidth: 1, borderColor: c.line, overflow: 'hidden', backgroundColor: c.glow }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flex: 1, width: 0, minWidth: '100%', minHeight: 0, overflow: 'hidden' }}><Preview app={app} facts={facts} host={host} code={code.ok ? code.svg : null} /></View>
      <View style={{ height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}><Sign app={app} /><T size={12.5} weight={700} numberOfLines={1}>{t(`pubshare.${app}`)}</T></View></Pressable>)}</View>
    <Card onPress={() => { void copyIt(); }} style={{ marginTop: 11 }}><Between><View style={{ flexShrink: 1, minWidth: 0 }}><Title>{t('pubshare.copy-link')}</Title><Quiet>{(data.url ?? '').replace(/^https?:\/\//, '')}</Quiet></View><T size={14}>{t('share.copy')}</T></Between></Card>
    <LinkCard title={t('pubshare.more')} sub={t('pubshare.more-sub')} onPress={() => go('share')} />
    <Space high={11} /><Space /><Btn title={t('pubshare.back-to-today')} onPress={() => tab('today')} />
    <Quiet center style={{ marginTop: 10 }}>{t('pubshare.nothing-posted')}</Quiet></>;
}
export function PageShare() { const { t } = useLook(); return <IdentityPage title={t('pubshare.title')} sub={t('pubshare.sub')}>{(data, facts) => <Share data={data} facts={facts} />}</IdentityPage>; }
