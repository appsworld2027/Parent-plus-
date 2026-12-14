// L13: the personalised Today top (lane L1, src/today/TodayTop.tsx) driven by the shared personalisedSpace flag, so a coach
// turned on through coach_persona.prefs.space sees it with the env flag unset. Off or still loading → nothing loads (fail closed).
import React from 'react';
import { PersonalSpaceTop, type PersonalSpaceTopProps } from '../../today/TodayTop';
import { useSpaceFlag } from './SpaceFlag';

export function SpaceTodayTop(props: Omit<PersonalSpaceTopProps, 'enabled'>) {
  const flag = useSpaceFlag();
  return <PersonalSpaceTop {...props} enabled={flag.ready && flag.enabled} />;
}
