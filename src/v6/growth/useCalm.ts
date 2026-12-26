// The words of Growth for the coach who is signed in. Read when the screen opens and kept while it is open, so no line changes in front of the coach.
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { wordsNow } from '../coachType';
import { calmly, type CALM } from './calm';

export function useCalm(): (key: keyof typeof CALM) => ReturnType<typeof calmly> {
  const { academy, session } = useAuth(), [type] = useState(() => wordsNow(session?.user.id ?? '', academy?.id ?? '')?.coachType ?? null); return key => calmly(type, key);
}
