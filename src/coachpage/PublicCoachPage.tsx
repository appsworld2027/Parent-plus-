import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { PublicPage } from './page';
import { loadSharedPage } from './service';
// Opened from a coach's link (/c/<token>). No sign-in. Unknown, switched-off and failed loads show the same plain message.
export const tokenFromPath = (path: string) => /^\/c\/([A-Za-z0-9]{64})\/?$/.exec(path)?.[1] ?? null;
import { VisitorForm } from '../visitors/VisitorForm';
export function PublicCoachPage({ token }: { token: string }) {
  const [state, setState] = useState<{ page: PublicPage | null } | 'loading' | 'error'>('loading');
  useEffect(() => { let alive = true; loadSharedPage(token).then(p => { if (alive) setState({ page: p }); }).catch(() => { if (alive) setState('error'); }); return () => { alive = false; }; }, [token]);
  return <PublicView state={state} token={token} />;
}
export function PublicView({ state, token }: { state: { page: PublicPage | null } | 'loading' | 'error'; token?: string }) {
  return <ScrollView contentContainerStyle={s.wrap}><View style={s.card}>
    {state === 'loading' ? <Text style={s.body}>Loading…</Text> : state === 'error' ? <Text style={s.body}>This page could not load. Check your connection and try again.</Text>
      : !state.page ? <Text testID="public-unavailable" style={s.body}>This page is not available. Ask the coach for a new link.</Text>
      : <><Text style={s.kicker}>{state.page.coach_name}</Text><Text accessibilityRole="header" style={s.title}>{state.page.activity}</Text><Text style={s.body}>{state.page.about}</Text>
        <Text style={s.hint}>Age group: {state.page.age_group}</Text><Text style={s.hint}>Area: {state.page.area}</Text>{!!state.page.price_note && <Text style={s.hint}>{state.page.price_note}</Text>}{!!token && <VisitorForm token={token} coachName={state.page.coach_name} />}</>}
  </View></ScrollView>;
}
const s = StyleSheet.create({ wrap: { padding: 18, flexGrow: 1, backgroundColor: c.background }, card: { backgroundColor: c.surface, borderRadius: 18, padding: 20, gap: 10, borderWidth: 1, borderColor: c.border },
  kicker: { fontSize: 12, fontWeight: '700', color: c.sky }, title: { fontSize: 22, fontWeight: '700', color: c.text }, body: { fontSize: 15, lineHeight: 22, color: c.text }, hint: { fontSize: 13, color: c.muted } });
