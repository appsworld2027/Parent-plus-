// What the coach's spellings bring after a screen is drawn moves no button (QA-DEF-13795, 13798; V6-R-24): Review says it under its buttons, and what stood above them keeps its room.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

type First = { /** Where the question or refusal about these words stands. */ under: boolean | null; sure: boolean };
/** `busy`: the coach's own press is at work. What a press brings stands above the buttons as before: the finger is no longer on its way. */
export function useLate(busy: boolean) {
  const first = useRef(new Map<string, First>()), pressed = useRef(false); if (busy) pressed.current = true;
  useEffect(() => { if (!busy) pressed.current = false; });
  /** `about`: the words and whom they go to; other words are drawn afresh. `says`: there is a question or a refusal now. `sure`: "No child is named" could be said now; said later it would need another line. */
  return (about: string, says: boolean, sure = true): { under: boolean; sure: boolean } => {
    const was = first.current.get(about), now = was ?? { under: says ? false : null, sure }; if (was && was.under === null && says) now.under = !pressed.current;
    first.current.set(about, now); return { under: now.under === true, sure: sure && now.sure && !now.under };
  };
}
/** Keeps the height it once had. Give it a `key` for what it is about. */
export function Held({ least = 0, top, children }: React.PropsWithChildren<{ least?: number; top?: number }>) {
  const [room, setRoom] = useState(least); return <View style={{ marginTop: top, minHeight: room }} onLayout={e => { const h = e.nativeEvent.layout.height; setRoom(was => (h > was + 0.5 ? h : was)); }}>{children}</View>;
}
