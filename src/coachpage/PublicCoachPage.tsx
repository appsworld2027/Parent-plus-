import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { themeFor } from '../identity';
import { ActivityArt, Avatar, avatarPropFor } from '../identity/avatars';
import { getPack } from '../curriculum';
import type { PackCode } from '../curriculum';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import type { PublicPage } from './page';
import { CHANNEL_LABELS, MODE_LABELS, pageHead, pageSections, refFromPath, type PageHead, type PageRef, type PublicPageV2 } from './pageV2';
import { loadFaqByRef, loadPublicPageV2, loadSharedPage } from './service';
import { faqFactsFromPage } from './pageFacts';
import { FaqChips } from '../faq/ui';
import { VisitorForm } from '../visitors/VisitorForm';
import type { RpcLike } from '../visitors/rules';
import { supabase } from '../auth/client';
import { questionKeyForIntent, recordPageEvent, type PageEventClient } from '../analytics';
// Opened from a coach's link (/c/<token>, or /c/<slug> with V4+ on). No sign-in. Unknown, switched-off and failed loads show the same plain message.
export const tokenFromPath = (path: string) => /^\/c\/([A-Za-z0-9]{64})\/?$/.exec(path)?.[1] ?? null;
// D-V4P-03: a token link always works (V4); a readable slug is served only with the V4+ flag on (personalisedSpace, env), so V4 stays unchanged.
export function publicRefFromPath(path: string, env: string | null | undefined = spaceEnv()): PageRef | null {
  const ref = refFromPath(path); if (!ref) return null;
  return ref.kind === 'token' || personalisedSpaceEnabled({ env, prefs: null }) ? ref : null;
}
export function PublicCoachPage({ token, pageRef }: { token?: string; pageRef?: PageRef }) {
  const ref: PageRef | null = pageRef ?? (token ? { kind: 'token', ref: token } : null);
  return ref && personalisedSpaceEnabled({ env: spaceEnv(), prefs: null }) ? <PublicCoachPageV2 pageRef={ref} /> : <PublicCoachPageV4 token={ref?.kind === 'token' ? ref.ref : ''} />;
}
function PublicCoachPageV4({ token }: { token: string }) {
  const [state, setState] = useState<{ page: PublicPage | null } | 'loading' | 'error'>('loading'), [tries, setTries] = useState(0);
  useEffect(() => { let alive = true; loadSharedPage(token).then(p => { if (alive) setState({ page: p }); }).catch(() => { if (alive) setState('error'); }); return () => { alive = false; }; }, [token, tries]);
  return <PublicView state={state} token={token} onRetry={() => { setState('loading'); setTries(n => n + 1); }} />;
}
// V2-37: a guest who cannot see the page gets one calm message and a clear next step (try again when the load failed, and a way to the home page).
const goHome = () => { try { globalThis.location?.assign('/'); } catch { /* a guest without a location has nothing to leave to */ } };
function GuestAction({ label, onPress, soft }: { label: string; onPress: () => void; soft?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.guestBtn, soft && s.guestSoft]}><Text style={soft ? s.guestSoftText : s.guestBtnText}>{label}</Text></Pressable>;
}
export function PublicView({ state, token, onRetry }: { state: { page: PublicPage | null } | 'loading' | 'error'; token?: string; onRetry?: () => void }) {
  return <ScrollView contentContainerStyle={s.wrap}><View style={s.card}>
    {state === 'loading' ? <Text style={s.body}>Loading…</Text> : state === 'error' ? <><Text accessibilityRole="alert" style={s.body}>This page could not load. Check your connection and try again.</Text>
      {!!onRetry && <GuestAction label="Try again" onPress={onRetry} />}<GuestAction label="Go to home" soft onPress={goHome} /></>
      : !state.page ? <><Text testID="public-unavailable" style={s.body}>This page is not available. Ask the coach for a new link.</Text><GuestAction label="Go to home" soft onPress={goHome} /></>
      : <><Text style={s.kicker}>{state.page.coach_name}</Text><Text accessibilityRole="header" style={s.title}>{state.page.activity}</Text><Text style={s.body}>{state.page.about}</Text>
        <Text style={s.hint}>Age group: {state.page.age_group}</Text><Text style={s.hint}>Area: {state.page.area}</Text>{!!state.page.price_note && <Text style={s.hint}>{state.page.price_note}</Text>}{!!token && <VisitorForm token={token} coachName={state.page.coach_name} />}</>}
  </View></ScrollView>;
}

// 8.14: search engines and link previews (web only). The rules live in pageHead (pure, tested).
export function headMetaEntries(h: PageHead): ['name' | 'property', string, string][] {
  return [['name', 'robots', h.robots], ['name', 'description', h.description], ...Object.entries(h.og).map(([k, v]): ['name' | 'property', string, string] => [k.startsWith('twitter:') ? 'name' : 'property', k, v])];
}
// The one place the app builds the head after a load: it passes the page origin so og:image / og:url / twitter:card are set.
// NOTE (8.14): these tags are written by script, so crawlers that do not run JavaScript (WhatsApp, Facebook) do not read them; that needs a server-side head.
export function headForLoad(r: PublicPageV2 | null, kind: PageRef['kind'], picture?: string): PageHead { return pageHead(r, kind, globalThis.location?.origin, picture); }
function applyHead(h: PageHead) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  document.title = h.title;
  const meta = (attr: 'name' | 'property', key: string, value: string) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`); if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', value);
  };
  for (const [attr, k, v] of headMetaEntries(h)) meta(attr, k, v);
}
// P137 LOW: the V4+ page never receives the unlisted token. The V4 visitor form is reused with a client that sends the page ref
// (slug or token) to the by-ref functions (supabase/candidates/202612141829_coach_page_v2_c.sql).
const BY_REF: Record<string, string> = { get_shared_page_batches: 'get_page_batches_by_ref', submit_visitor_request: 'submit_visitor_request_by_ref', submit_visitor_request_v2: 'submit_visitor_request_v2_by_ref' };
export function refClient(base: RpcLike): RpcLike {
  return { rpc: (name, args) => { const to = BY_REF[name]; if (!to) return base.rpc(name, args); const { p_token, ...rest } = args ?? {}; return base.rpc(to, { p_ref: p_token, ...rest }); } };
}
// 10.14: one counted view per ref per page load (a re-render or a reload of the component never double counts). Fire and forget.
const viewed = new Set<string>();
export async function recordViewOnce(client: PageEventClient | null | undefined, ref: PageRef): Promise<void> {
  if (viewed.has(ref.ref)) return; viewed.add(ref.ref); await recordPageEvent(client, ref.ref, 'view');
}
function PublicCoachPageV2({ pageRef }: { pageRef: PageRef }) {
  const [tries, setTries] = useState(0);
  const [state, setState] = useState<{ page: PublicPageV2 | null } | 'loading' | 'error'>('loading'), [faq, setFaq] = useState<Partial<Record<string, string>> | null>(null);
  useEffect(() => {
    let alive = true;
    loadPublicPageV2(pageRef).then(r => { if (!alive) return; setState({ page: r }); if (r) void recordViewOnce(supabase as unknown as PageEventClient, pageRef); applyHead(headForLoad(r, pageRef.kind)); if (r) void loadFaqByRef(pageRef).then(a => { if (alive) setFaq(a); }); })
      .catch(() => { if (alive) { setState('error'); applyHead(headForLoad(null, pageRef.kind)); } });
    return () => { alive = false; };
  }, [pageRef.kind, pageRef.ref, tries]);
  return <PublicViewV2 state={state} pageRef={pageRef} faqAnswers={faq} onRetry={() => { setState('loading'); setTries(n => n + 1); }} />;
}
// W3.2 V4+ public page: coach theme (2.09: one source, the persona theme copied into the snapshot; none declared → the pack accent Today shows), illustration or the coach's own photo,
// about, optional experience (hidden when empty), programmes, live class times, teaching mode, the in-app request and optional channels.
export function PublicViewV2({ state, pageRef, client, preview, faqAnswers, onRetry }: { onRetry?: () => void; state: { page: PublicPageV2 | null } | 'loading' | 'error'; pageRef?: PageRef; client?: RpcLike | null; preview?: boolean; faqAnswers?: Partial<Record<string, string>> | null }) {
  if (state === 'loading' || state === 'error' || !state.page) return <PublicView state={state === 'loading' || state === 'error' ? state : { page: null }} onRetry={onRetry} />;
  return <ScrollView contentContainerStyle={s.wrap}><PublicCardV2 page={state.page} pageRef={pageRef} client={client} preview={preview} faqAnswers={faqAnswers} /></ScrollView>;
}
// 8.11: the one render of the public page. The coach's live preview calls it with preview on: same sections and theme, a banner, and no working request form.
export function PublicCardV2({ page: p, pageRef, client, preview, faqAnswers }: { page: PublicPageV2; pageRef?: PageRef; client?: RpcLike | null; preview?: boolean; faqAnswers?: Partial<Record<string, string>> | null }) {
  const [preferredLabel, setPreferredLabel] = useState<string | undefined>();
  const theme = themeFor({ themeKey: p.theme_key ?? getPack(p.pack as PackCode).theme.accent }), sections = pageSections(p);
  const prop = avatarPropFor(p.pack as PackCode, undefined); // pack illustration + neutral avatar (appearance never follows gender; the snapshot carries no avatar style)
  const accent = { color: theme.accent }, rule = { borderColor: theme.accent };
  return <View style={[s.card, rule]}>
    {preview && <View testID="page-preview-banner" accessibilityRole="alert" style={[s.banner, rule]}><Text style={s.hint}>Preview: only you can see this. Parents see it after you share.</Text></View>}
    {p.photo_url ? <Image testID="coach-photo" source={{ uri: p.photo_url }} accessibilityLabel={`Photo of ${p.coach_name}`} style={s.photo} />
      : <View style={s.art}><View testID="page-illustration" accessibilityLabel={`${p.activity} illustration`} style={s.illustration}><ActivityArt prop={prop} accent={theme.accent} size={128} /></View>
        <View testID="page-avatar"><Avatar style="neutral" prop={prop} accent={theme.accent} size={64} /></View></View>}
    <Text style={[s.kicker, accent]}>{p.coach_name}</Text><Text accessibilityRole="header" style={s.title}>{p.activity}</Text><Text style={s.body}>{p.about}</Text>
    <Text style={s.hint}>Age group: {p.age_group}</Text><Text style={s.hint}>Area: {p.area}</Text>{!!p.price_note && <Text style={s.hint}>{p.price_note}</Text>}
    {/* 10.04: this view is only reached with the V4+ flag on, so the chips are enabled; answers come from the published record only. */}
    <Section title="Ask about classes" color={theme.accent}><FaqChips enabled showQuestionBox facts={faqFactsFromPage(p, faqAnswers)} onRoute={scrollToRequest} onAsk={intent => { if (pageRef && !preview) void recordPageEvent(supabase as unknown as PageEventClient, pageRef.ref, 'question', questionKeyForIntent(intent)); }} /></Section>
    {sections.includes('experience') && <Section title="About the coach" color={theme.accent}>{[p.experience, p.qualifications, p.philosophy].filter(Boolean).map((t, i) => <Text key={i} style={s.body}>{t}</Text>)}</Section>}
    {sections.includes('programmes') && <Section title="Programmes" color={theme.accent}>{p.programmes.map((g, i) => <View key={i} style={s.item}><Text style={s.itemTitle}>{g.name}</Text>
      {g.outcomes.map((o, j) => <Text key={j} style={s.hint}>• {o}</Text>)}</View>)}</Section>}
    {sections.includes('timings') && <Section title="Class times" color={theme.accent}>{p.timings.map((t, i) => <View key={i} style={s.item}><Text style={s.itemTitle}>{t.label}</Text>
      <Text style={s.hint}>{t.day} {t.time} · {t.minutes} min</Text>{t.seats !== null && <Text style={s.hint}>{t.seats} seats open</Text>}
      {!!pageRef && t.label !== 'Class group' && <Pressable accessibilityRole="button" accessibilityLabel={`Ask about ${t.label}`} onPress={() => setPreferredLabel(t.label)} style={s.ask}><Text style={s.askText}>Ask about this class</Text></Pressable>}</View>)}</Section>}
    {sections.includes('mode') && <Section title="How I teach" color={theme.accent}><Text style={s.body}>{p.teaching_modes.map(m => MODE_LABELS[m]).join(' · ')}</Text></Section>}
    {preview ? <Section title="Express interest" color={theme.accent} nativeID="page-request"><Text style={s.hint}>Parents send their request here. It is switched off in the preview.</Text></Section>
      : !!pageRef && <Section title="Express interest" color={theme.accent} nativeID="page-request"><VisitorForm token={pageRef.ref} client={client !== undefined ? client : supabase ? refClient(supabase as unknown as RpcLike) : null} coachName={p.coach_name} preferredLabel={preferredLabel} /></Section>}
    {sections.includes('channels') && <Text style={s.hint}>Also reachable by: {p.contact_channels.map(ch => CHANNEL_LABELS[ch]).join(', ')}. Send a request above and say which you prefer.</Text>}
  </View>;
}
// Web only: the FAQ route buttons (Express interest, Ask the coach) take the visitor to the request form just below.
const scrollToRequest = () => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.getElementById('page-request')?.scrollIntoView?.({ behavior: 'smooth' }); };
function Section({ title, color, children, nativeID }: { title: string; color: string; children: React.ReactNode; nativeID?: string }) {
  return <View nativeID={nativeID} style={s.section}><Text accessibilityRole="header" style={[s.sectionTitle, { color }]}>{title}</Text>{children}</View>;
}
const s = StyleSheet.create({ guestBtn: { minHeight: 44, borderRadius: 12, backgroundColor: c.text, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, alignSelf: 'flex-start' }, guestBtnText: { color: c.background, fontWeight: '700' }, guestSoft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, guestSoftText: { color: c.text, fontWeight: '700' }, ask: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }, askText: { color: c.text, fontWeight: '700', textDecorationLine: 'underline' }, wrap: { padding: 18, flexGrow: 1, backgroundColor: c.background }, card: { backgroundColor: c.surface, borderRadius: 18, padding: 20, gap: 10, borderWidth: 1, borderColor: c.border },
  kicker: { fontSize: 12, fontWeight: '700', color: c.sky }, title: { fontSize: 22, fontWeight: '700', color: c.text }, body: { fontSize: 15, lineHeight: 22, color: c.text }, hint: { fontSize: 13, color: c.muted },
  photo: { width: 96, height: 96, borderRadius: 48 }, art: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 }, illustration: { borderRadius: 14, overflow: 'hidden' },
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, padding: 8 }, section: { gap: 6, marginTop: 6 }, sectionTitle: { fontSize: 15, fontWeight: '700' }, item: { gap: 2 }, itemTitle: { fontSize: 14, fontWeight: '700', color: c.text } });
