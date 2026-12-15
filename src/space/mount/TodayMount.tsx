// L13: the personalised Today top (lane L1, src/today/TodayTop.tsx) driven by the shared personalisedSpace flag, so a coach
// turned on through coach_persona.prefs.space sees it with the env flag unset. Off or still loading → nothing loads (fail closed).
import React, { useEffect, useMemo } from 'react';
import { createTodayAnalytics } from '../../analytics';
import { PersonalSpaceTop, type PersonalSpaceTopProps } from '../../today/TodayTop';
import { useSpaceFlag } from './SpaceFlag';

type AnalyticsClient = Parameters<typeof createTodayAnalytics>[0];
// `analytics`: the signed-in coach's client and user id; the events (today_opened, card_shown/opened/dismissed) are written to
// product_events only while the flag is on, and a missing client or an unapplied table never affects Today.
export function SpaceTodayTop({ analytics, ...props }: Omit<PersonalSpaceTopProps, 'enabled' | 'track'> & { analytics?: { client: AnalyticsClient; userId: string } }) {
  const flag = useSpaceFlag();
  const on = flag.ready && flag.enabled;
  const sink = useMemo(() => (on && analytics ? createTodayAnalytics(analytics.client, analytics.userId) : null), [on, analytics?.client, analytics?.userId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => sink?.stop(), [sink]);
  return <PersonalSpaceTop {...props} track={sink ? sink.track : undefined} enabled={on} />;
}
