// What all eight identity screens have in common: the frame, the states, who may use them, and the Share button.
import { useOnline } from '../../ui/useOnline';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { sharingEntitlements, type ShareRole } from '../../sharing';
import { Btn, useFace } from '../../ui/v6/kit';
import { CoachAvatar, useCharacter } from '../../ui/v6/pictures';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page, useLook, useShell } from '../shell';
import { shareFile, type FileKind } from './actions';
import { assetSnapshot, glanceOf } from './facts';
import { useFacts, type Facts } from './useFacts';
import { useStill } from '../../ui/v6/still';
import { useIdentity, type Identity } from './useIdentity';

type Draw = (data: Identity, facts: Facts, reload: () => Promise<void>) => React.ReactNode;
export function IdentityPage({ title, sub, children }: { title: string; sub: string; children: Draw }) {
  const role = useAuth().academy?.role as ShareRole | undefined, { t } = useLook();
  return <Page title={title} sub={sub}>
    {sharingEntitlements(role).identityAssets ? <Loaded>{children}</Loaded> : <EmptyCard icon="🏫" title={t('share.staff-title')} message={t('share.staff-message')} />}
  </Page>;
}
function Loaded({ children }: { children: Draw }) {
  const { data, failed, retry, reload } = useIdentity();
  if (failed) return <ErrorCard onRetry={retry} />;
  if (!data) return <Loading />;
  return <Drawn data={data} reload={reload}>{children}</Drawn>;
}
function Drawn({ data, reload, children }: { data: Identity; reload: () => Promise<void>; children: Draw }) {
  return <>{children(data, useFacts(data), reload)}</>;
}
/** The markup of the avatar drawn inside `box`; only a browser has one. */
const drawing = (box: unknown) => { const svg = (box as HTMLElement | null)?.querySelector?.('svg'); return svg ? new XMLSerializer().serializeToString(svg) : ''; };
/** V6's "Share" under a format: hands over the file when the page is live, then opens Create & share. */
/** The three facts on the visiting card, on the screen and in the file. */
export const cardFacts = (f: Facts) => [f.days && `🗓 ${f.days}`, f.hours && `🕓 ${f.hours}`, f.area && `📍 ${f.area}`].filter(Boolean) as string[];
export function ShareButton({ kind, data, facts, top = 10 }: { kind: FileKind; data: Identity; facts: Facts; top?: number }) {
  const { t, c, lib } = useLook(), font = useFace(), who = useCharacter(), avatar = useRef<React.ComponentRef<typeof View>>(null), shell = useShell(), still = useStill(), online = useOnline(), [busy, setBusy] = useState(false), lock = useRef(false);
  const press = async () => {
    if (lock.current) return;
    // The names that must stay off the file are read first; without a connection that only fails after seconds.
    if (data.url && !online) { shell.toast(t('share.offline')); return; }
    lock.current = true; setBusy(true);
    try {
      if (data.url) {
        const theme = { key: 'v4' as const, base: c.base, surface: c.panelFrom, raised: c.panelTo, text: c.ink, muted: c.muted, accent: c.accent, onAccent: c.onAccent };
        const snap = assetSnapshot({ coachName: kind === 'brochure' ? facts.parentName : facts.name /* the brochure prints it in its last line */, ownName: data.published?.coach_name ?? '', activity: facts.subject, area: facts.area, ageGroup: facts.age, about: facts.about, timings: data.timings, ...(kind === 'brochure' && { title: t('brochure.subject-programme', { subject: facts.subject }), by: facts.withCoach, fee: data.published?.price_note.trim(), gains: facts.gains, glance: glanceOf(facts, t) }) }, data.url);
        const out = await shareFile(kind, snap, theme, data.origin, { c, font: font ?? 'sans-serif', character: who && lib.picture(who.id, 358, 3), avatar: drawing(avatar.current), words: { coach: facts.parentName, with: facts.withCoach, tag: facts.tag,
          facts: cardFacts(facts), join: t('creative.join'), classes: t('common.subject-classes', { subject: facts.subject }), scan: t('card.scan-to-enquire') } }, still());
        if (out === 'left') return;
        if (typeof out === 'object') shell.toast(t(out.onPage ? 'share.not-in-public' : 'share.not-in-public-other', { what: t(`page.field-${out.unfit}`) }));
        else if (out !== 'shared') shell.toast(t(out === 'saved' ? 'share.saved' : 'share.file-failed'));
      }
      shell.go('share');
    } finally { lock.current = false; setBusy(false); }
  };
  return <View style={{ marginTop: top }}>
    {/* The avatar as the file needs it, never seen or read here. */}
    <View ref={avatar} aria-hidden importantForAccessibility="no-hide-descendants" style={{ display: 'none' }}><CoachAvatar size={90} /></View>
    <Btn kind="main" title={t('share.button')} disabled={busy} onPress={() => void press()} /></View>;
}
