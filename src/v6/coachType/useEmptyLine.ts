// The coach type's words for a place that is still empty, standing where V6's own title and line stand; its picture and button stay V6's. null: V6's words.
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { wordsNow } from './guess';
import { emptyLine } from './lines';

export type EmptyPlace = 'students' | 'classes' | 'inbox' | 'fees';
/** Not on Feedback: it is empty only for a coach without a class, and the lines there speak of the class just taught (review P284 on #850).
 *  For owners only: what staff read in these places says who does it, the same on every screen (QA-DEF-13486, P280 finding 6).
 *  Read when the screen opens and kept while it is open. Stage 0 is none: a line made for one stage of Today stays on Today. */
export function useEmptyLine(place: EmptyPlace): { title: string; text: string } | null {
  const { academy, session } = useAuth(), [line] = useState(() => emptyLine(wordsNow(session?.user.id ?? '', academy?.id ?? ''), place, 0)); return line;
}
