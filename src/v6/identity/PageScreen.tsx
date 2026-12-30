// V6-SCR-39 Your page (CHG-20): the page as a parent reads it, with one bar under it: publish, or unpublish and share. After Publish comes the celebration (V6-R-66).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWindowDimensions, View, type ScrollView } from 'react-native';
import { Btn, T, useRoom } from '../../ui/v6/kit';
import { Banner, Title } from '../../ui/v6/parts';
import { useStill, useStillUnasked } from '../../ui/v6/still';
import { MAIN_MARK } from '../../ui/v6/dock';
import { FILLS, IN_APP, PageInApp } from '../parent/Screens';
import { hasAddress } from '../../coachpage/pageV2';
import { useLook, useShell } from '../shell';
import { Correct } from './Correct';
import { notedLeftOut, publish, showNewClasses, unpublish, type Published } from './actions';
import { pageTrouble } from './facts';
import { ownPage } from './ownPage';
import { IdentityPage } from './parts';
import type { Facts } from './useFacts';
import type { Identity } from './useIdentity';

const MIDDLE = { alignSelf: 'center' } as const;
type Parts = { data: Identity; facts: Facts; reload: () => Promise<void> };
const HERE = ['age_group', 'area', 'price_note'], NAMED = ['activity', 'about', ...HERE, 'slug']; // what "Correct what parents read" has a field for, and what has a name of its own
/** What the coach has to know about the words on the page. `field`: it can be corrected here. */
function useNews(data: Identity, problem: Published | null): { words: string; field: boolean } {
  const { t } = useLook(), said = (all: string[]) => [...new Set(all.map(f => t((NAMED.includes(f) ? `page.field-${f}` : 'page.field-other') as never)))].join(', ');
  if (problem && 'fields' in problem) return { words: t('page.fix', { what: said(problem.fields) }), field: problem.fields.some(f => HERE.includes(f)) };
  const left = data.live ? notedLeftOut() : []; if (left.length) return { words: t('page.replaced', { what: said(left) }), field: left.some(f => HERE.includes(f)) };
  const trouble = pageTrouble(data.my.status, data.my.removed), taken = data.my.removed ?? []; // what the database took off since the last Publish
  if (!trouble) return { words: '', field: false }; if (trouble === 'off') return { words: t('page.went-off'), field: false };
  const here = taken.every(r => HERE.includes(r.field)); return { words: `${t('page.taken-off', { what: said(taken.map(r => r.field)) })}${here ? ` ${t('page.write-again')}` : ''}`, field: here };
}
function Bar({ data, facts, reload, settled, onCorrect }: Parts & { /** This opening no longer adds classes by itself. */ settled: React.MutableRefObject<boolean>; onCorrect: () => void }) {
  const { t, c } = useLook(), room = useRoom('100%'), { go, toast } = useShell(), still = useStillUnasked(), stays = useStill(), [busy, setBusy] = useState(false), [problem, setProblem] = useState<Published | null>(null), lock = useRef(false), old = useRef<(() => void) | void>(undefined), news = useNews(data, problem);
  const once = async (work: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); old.current?.(); old.current = undefined; // what the last try said is no longer true
    try { await work(); await reload(); } finally { lock.current = false; setBusy(false); }
  };
  // Once per opening: if it cannot be done the page stays as it was, and the next opening tries again.
  useEffect(() => {
    if (settled.current || !data.live || !data.adds.length) return;
    settled.current = true;
    const added = data.adds.map(b => b.name).join(', ');
    void once(async () => { if (await showNewClasses(data)) toast(t('page.added', { classes: added })); });
  });
  const off = () => once(async () => { setProblem(null); notedLeftOut([]); const keeps = hasAddress(data.published ? data.published.slug : data.my.v2.slug, data.names, data.my.ownAddress), done = await unpublish(); if (done === true) toast(t(keeps ? 'page.unpublished-address' : 'page.unpublished')); else old.current = toast(t(done === 'unconfirmed' ? 'auth.verify-email' : done === null ? 'page.not-known' : 'page.not-changed'), 'stays'); });
  const on = () => once(async () => {
    setProblem(null); notedLeftOut([]);
    const here = stays(), r = await publish(data, { activity: facts.subject, about: facts.about }, still());
    if ('left' in r) return;
    if (r.ok) { notedLeftOut(r.replaced); if (here()) go('published'); }
    else if ('fields' in r) setProblem(r);
    else if (here()) old.current = toast(t(r.unconfirmed ? 'auth.verify-email' : r.unknown ? 'page.not-known' : 'page.not-changed'), 'stays');
  });
  return <>
    {!!news.words && <View accessibilityRole="alert"><Banner tone="warn">{news.words}</Banner>{news.field && <View style={{ marginTop: 8 }}><Btn small title={t('page.correct-it')} onPress={onCorrect} /></View>}</View>}
    <View testID="v6-publish-bar" style={{ flexDirection: 'row', flexWrap: 'wrap' /* very large words push the buttons under them */, alignItems: 'center', gap: 8, paddingTop: 11, paddingHorizontal: 2, paddingBottom: 2 }}>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 100, minWidth: 0, ...room }}><Title>{t(data.live ? 'page.bar-live-title' : 'page.bar-draft-title')}</Title><T size={12.5} line={1.3} color={c.muted} style={{ marginTop: 2 }}>{t(data.live ? 'page.bar-live' : 'page.bar-draft')}</T></View>
      {data.live ? <><Btn small title={t('page.unpublish')} disabled={busy} onPress={() => void off()} style={MIDDLE} /><View {...MAIN_MARK} style={MIDDLE}><Btn small kind="main" title={t('share.button')} disabled={busy} onPress={() => go('pubshare')} /></View></>
        : <View {...MAIN_MARK} style={MIDDLE}><Btn kind="main" wide={false} title={t('page.publish-my-page')} disabled={busy} onPress={() => void on()} /></View>}
    </View></>;
}
/** The page and its bar fill the screen exactly, as V6.5 draws them; "Correct what parents read", which V6.5 has no place for, is reached by scrolling on (05-DECISIONS section 23). */
function Whole({ data, facts, reload, scroll, room }: Parts & { /** How high the part between the title and the menu is. */ room: number; scroll: React.RefObject<React.ComponentRef<typeof ScrollView> | null> }) {
  const { coach } = useLook(), { width, height } = useWindowDimensions(), [open, setOpen] = useState(false), [seen, setSeen] = useState({ at: '', h: 0, least: 0 }), [needs, setNeeds] = useState(0), settled = useRef(false);
  // Measured again when the title or the menu takes more or less room (QA-DEF-15035).
  // While it is measured the page is at least this high: a guess until the bar has said what it needs. A height that only this made is not the screen's, and is measured again when less is needed (QA-DEF-15050).
  const least = needs || Number(FILLS.minHeight);
  const at = `${width} ${height} ${Math.round(room)}`, whole = seen.at === at && least >= seen.least ? seen.h : 0, h = whole && Math.max(whole, needs);
  const drawn = useRef({ at, least }); useLayoutEffect(() => { drawn.current = { at, least }; });
  /** By what is drawn when the answer comes. */
  const take = (high: number) => { const d = drawn.current; if (high > 0) setSeen({ at: d.at, h: high, least: high <= d.least ? d.least : 0 }); };
  // Free to fill the screen again it may be exactly as high as before, and then no layout event comes: so it is asked.
  const box = useRef<React.ComponentRef<typeof View>>(null); useLayoutEffect(() => { if (whole) return; let live = true; box.current?.measure((_x, _y, _w, high) => { if (live) take(high); }); return () => { live = false; }; }, [at, whole, least]);
  const correct = () => { setOpen(true); requestAnimationFrame(() => scroll.current?.scrollTo?.({ y: h, animated: true })); };
  return <><View ref={box} style={h ? { height: h } : [FILLS, needs > 0 && { minHeight: needs } /* on a low phone the page above gets lower, so that Publish and Share stay over the menu (V6-R-73) */]} onLayout={() => { if (!whole) box.current?.measure((_x, _y, _w, high) => take(high)); }}>
    <PageInApp page={ownPage(data, coach)} onNeeds={setNeeds}><Bar data={data} facts={facts} reload={reload} settled={settled} onCorrect={correct} /></PageInApp></View>
    {(h > 0 || open) && <Correct data={data} facts={facts} reload={reload} open={open} setOpen={setOpen} onClass={() => { settled.current = true; }} />}</>;
}
export function PageScreen() {
  const { t } = useLook(), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null), [room, setRoom] = useState(0);
  return <IdentityPage title={t('page.your-page')} sub={live => t(live ? 'page.sub-live' : 'page.sub-draft')} contentStyle={IN_APP} scrollRef={scroll} onRoom={setRoom}>{(data, facts, reload) => <Whole data={data} facts={facts} reload={reload} scroll={scroll} room={room} />}</IdentityPage>;
}
