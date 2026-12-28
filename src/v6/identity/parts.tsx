// What all eight identity screens have in common: the frame, the states, who may use them, and the Share button.
import { useOnline } from '../../ui/useOnline';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { sharingEntitlements, type ShareRole } from '../../sharing';
import { Btn, useFace } from '../../ui/v6/kit';
import { CoachAvatar, useCharacter } from '../../ui/v6/pictures';
import { MessageCard } from '../../ui/v6/parts';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page, useLook, useShell } from '../shell';
import type { MadeFile } from '../../creative/ui';
import { handOver, makeFile, pageGone, shareFile, type FileKind } from './actions';
import { assetSnapshot, glanceOf } from './facts';
import { useFacts, type Facts } from './useFacts';
import { useStill } from '../../ui/v6/still';
import { useIdentity, type Identity } from './useIdentity';

type Draw = (data: Identity, facts: Facts, reload: () => Promise<void>) => React.ReactNode;
export function IdentityPage({ title, sub, contentStyle, scrollRef, onRoom, children }: { title: string; sub: string | ((live: boolean) => string); children: Draw } & Pick<React.ComponentProps<typeof Page>, 'contentStyle' | 'scrollRef' | 'onRoom'>) {
  const role = useAuth().academy?.role as ShareRole | undefined, { t } = useLook();
  const may = sharingEntitlements(role).identityAssets, page = (data?: Identity) => ({ title, sub: typeof sub === 'string' ? sub : data && sub(data.live), contentStyle, scrollRef, onRoom });
  return may ? <Loaded page={page}>{children}</Loaded> : <Page {...page()}><EmptyCard icon="🏫" title={t('share.staff-title')} message={t('share.staff-message')} /></Page>;
}
function Loaded({ page, children }: { page: (data?: Identity) => React.ComponentProps<typeof Page>; children: Draw }) {
  const { t } = useLook(), { data, failed, retry, reload } = useIdentity();
  return <Page {...page(data)}>{failed === 'unconfirmed' ? <MessageCard alert icon="✉️" title={t('shell.error-title')} message={t('auth.verify-email')} action={t('shell.try-again')} onPress={retry} /> : failed ? <ErrorCard onRetry={retry} /> : !data ? <Loading /> : <Drawn data={data} reload={reload}>{children}</Drawn>}</Page>;
}
function Drawn({ data, reload, children }: { data: Identity; reload: () => Promise<void>; children: Draw }) {
  return <>{children(data, useFacts(data), reload)}</>;
}
/** The avatar drawn inside `box`: V6's small drawing as markup, or the painted one's address, `large` for a file that is seen bigger than the screen's. Only a browser has one. */
const drawing = (box: unknown, large: string | null) => { const svg = (box as HTMLElement | null)?.querySelector?.('svg'), painted = svg?.querySelector('image')?.getAttribute('href'); return painted ? large ?? painted : (svg ? new XMLSerializer().serializeToString(svg) : ''); };
/** The three facts on the visiting card, on the screen and in the file. */
export const cardFacts = (f: Facts) => [f.days && `🗓 ${f.days}`, f.hours && `🕓 ${f.hours}`, f.area && `📍 ${f.area}`].filter(Boolean) as string[];
const FRESH_MS = 300_000; // the children's names that must stay off are read again after five minutes
/** The avatar's drawing is left out, because it stands on the screen only after the first drawing; which avatar it is, is said beside it. */
const keyOf = (order: readonly unknown[]) => JSON.stringify(order, (k, v) => (k === 'avatar' ? undefined : v));
/** Makes the file of a format and hands it to the phone, saying what went wrong. "left": the coach has gone, is offline, or an earlier tap is still at work. `drawing` has to stand on the screen that uses it. */
export function useFile(data: Identity, facts: Facts, /** The one format to make before the tap. */ ahead?: FileKind) {
  const { t, c, lib, chosen } = useLook(), font = useFace(), who = useCharacter(), avatar = useRef<React.ComponentRef<typeof View>>(null), shell = useShell(), still = useStill(), online = useOnline(), [busy, setBusy] = useState(false), lock = useRef(false);
  /** What a file is made from. */
  const order = (kind: FileKind) => {
    const theme = { key: 'v4' as const, base: c.base, surface: c.panelFrom, raised: c.panelTo, text: c.ink, muted: c.muted, accent: c.accent, onAccent: c.onAccent };
    const snap = assetSnapshot({ coachName: kind === 'brochure' ? facts.parentName : facts.name /* the brochure prints it in its last line */, ownName: data.published?.coach_name ?? '', activity: facts.subject, area: facts.area, ageGroup: facts.age, about: facts.about, timings: data.timings, ...(kind === 'brochure' && { title: t('brochure.subject-programme', { subject: facts.subject }), by: facts.withCoach, fee: data.published?.price_note.trim(), gains: facts.gains, glance: glanceOf(facts, t) }) }, data.url!, data.my.ownAddress);
    return [snap, theme, data.origin, { c, font: font ?? 'sans-serif', character: who && lib.picture(who.id, kind === 'story' ? 720 : 358, 3), avatar: drawing(avatar.current, lib.picture(`avatar/${chosen.avatar}`, 240, 3)), face: chosen.avatar, words: { coach: facts.parentName, with: facts.withCoach, tag: facts.tag,
          facts: cardFacts(facts), join: t('creative.join'), classes: t(kind === 'story' ? 'pubshare.classes' : 'common.subject-classes', { subject: facts.subject }), scan: t('card.scan-to-enquire'), see: t('pubshare.scan-to-see') } }] as const;
  };
  // Safari opens the share sheet only in the tap, and a picture takes longer than that: so it is made as the screen opens, and again when what it shows has changed.
  const made = useRef<{ key: string; at: number; files: MadeFile[] } | null>(null), first = ahead && data.url && online ? order(ahead) : null, key = first && keyOf(first);
  useEffect(() => { if (!ahead || !key) return; let here = true; const wants = order(ahead); void makeFile(ahead, ...wants).then(files => { if (here && Array.isArray(files)) made.current = { key: keyOf(wants), at: Date.now(), files }; }); return () => { here = false; }; }, [ahead, key]); // eslint-disable-line react-hooks/exhaustive-deps -- the key says all of it
  const make = async (kind: FileKind): Promise<'shared' | 'saved' | 'none' | 'left' | 'no-page'> => {
    if (lock.current) return 'left';
    // The names that must stay off the file are read first; without a connection that only fails after seconds.
    if (data.url && !online) { shell.toast(t('share.offline')); return 'left'; }
    lock.current = true; setBusy(true);
    try {
        if (!data.url) return 'no-page';
        const wants = order(kind), kept = made.current?.key === keyOf(wants) && Date.now() - made.current.at < FRESH_MS ? made.current.files : null;
        const out = await (kept ? handOver(kept) : shareFile(kind, ...wants, still())); // a picture that is ready is handed over in the tap itself
        if (out === 'left') return out;
        if (typeof out === 'object') { shell.toast(t(out.onPage ? 'share.not-in-public' : 'share.not-in-public-other', { what: t(`page.field-${out.unfit}`) })); return 'none'; }
        if (out !== 'shared') shell.toast(t(out === 'none' ? 'share.file-failed' : kind === 'story' ? 'pubshare.instagram-saved' : 'share.saved'));
        return out;
    } finally { lock.current = false; setBusy(false); }
  };
  return { busy, make, /** The avatar as the file needs it, never seen or read here. */ drawing: <View ref={avatar} aria-hidden importantForAccessibility="no-hide-descendants" style={{ display: 'none' }}><CoachAvatar size={90} /></View> };
}
/** V6's "Share" under a format: hands over the file when the page is live, then opens Create & share. The page is read meanwhile, never before (Safari: only in the tap): closed on another phone, the coach is told and Your page opens (QA-DEF-15014). */
export function ShareButton({ kind, data, facts, top = 10 }: { kind: FileKind; data: Identity; facts: Facts; top?: number }) {
  const { t } = useLook(), { go, toast } = useShell(), still = useStill(), { busy, make, drawing } = useFile(data, facts, kind);
  const press = async () => {
    const here = still(), out = make(kind), gone = data.url ? pageGone(data.url) : null; if (await out === 'left') return;
    const closed = await gone; if (!here()) return; if (closed) toast(t('share.publish-first')); go(closed ? 'page' : 'share');
  };
  return <View style={{ marginTop: top }}>{drawing}<Btn kind="main" title={t('share.button')} disabled={busy} onPress={() => { void press(); }} /></View>;
}
