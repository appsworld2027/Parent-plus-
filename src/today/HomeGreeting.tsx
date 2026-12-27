// FB18 B (D5): the home greeting. "Good morning" small, the coach's name large, then the date and a live clock. Shown on the
// coach's FIRST home visit of the session only (module flag; a new session = a new app load). Pure helpers are exported for tests.
// FB19: the date and live clock (with seconds) sit at the far right of the row; the whole line hides while the profile screen is open.
import React, { useEffect, useState } from 'react';
import { Text as RNText, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { useHomeEditing } from './homeEditing';

const hourIn = (timezone: string, now: Date): number => {
  try { return Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }).format(now)); } catch { return now.getHours(); }
};
export const greetingWord = (timezone: string, now: Date = new Date()): string => { const h = hourIn(timezone, now); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const homeDate = (timezone: string, now: Date = new Date()): string => {
  try { return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone }).format(now).replace(',', ''); } catch { return ''; }
};
export const homeClock = (timezone: string, now: Date = new Date()): string => {
  try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone: timezone }).format(now); } catch { return ''; }
};

let greeted = false;
/** Test hook: a new session. */
export const resetGreetingSession = () => { greeted = false; };

export function HomeGreeting({ name, timezone, now: clock = () => new Date(), tickMs = 1000 }: { name: string; timezone: string; now?: () => Date; tickMs?: number }) {
  // First home visit of the session: decided once on mount, then the flag stays set for every later visit.
  const [first] = useState(() => { const was = !greeted; greeted = true; return was; });
  const [now, setNow] = useState<Date>(() => clock());
  useEffect(() => { const t = setInterval(() => setNow(clock()), tickMs); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const editing = useHomeEditing();
  if (editing) return null; // after every hook: hiding never loses the first-visit decision above
  const who = name.trim().split(/\s+/)[0] ?? '';
  return <View testID="home-greeting" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', columnGap: 12 }}>
    {first ? <View style={{ flexShrink: 1 }}>
      <Text style={{ color: c.muted, fontSize: 13 }}>{greetingWord(timezone, now)}</Text>
      {/* The heading keeps the whole greeting as its name ("Good morning, Tripti") and the prototype heading style, now on the name. */}
      <Text testID="home-name" accessibilityRole="header" accessibilityLabel={who ? `${greetingWord(timezone, now)}, ${who}` : greetingWord(timezone, now)}
        style={{ fontSize: 30, lineHeight: 31.5, fontWeight: '700', letterSpacing: -1.2, color: c.white }}>{who || ' '}</Text>
    </View> : null}
    <RNText testID="home-date" style={{ color: c.muted, fontSize: 13, marginTop: 2, marginLeft: 'auto', textAlign: 'right' }}>{homeDate(timezone, now)} · <RNText testID="home-clock">{homeClock(timezone, now)}</RNText></RNText>
  </View>;
}
