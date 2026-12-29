// What a V6 screen can ask the shell for.
import { createContext, useContext, useEffect } from 'react';
import type { Params } from './nav';
import type { EarlierScreen, RouteName, Tab } from './routes';
import type { RecordAsk, ReviewAsk } from './sheets';

export type Shell = {
  route: RouteName | null; params: Params;
  /** A parent on the public page: never the coach's bar or menu (V6-R-70). */
  guest?: boolean;
  /** Next screen; Back returns here. */
  go: (route: RouteName, params?: Params) => void;
  /** That screen again when it stands behind this one, else as `go`. */
  to: (route: RouteName) => void;
  /** Next screen without a way back to this one (a finished form). */
  replace: (route: RouteName, params?: Params) => void;
  back: () => void;
  /** Another screen is behind this one, so Back returns to it. false: Back goes to Today, as when setup opened the app here (QA-DEF-13334). */
  behind: boolean;
  /** One of the four tabs, with nothing behind it. */
  tab: (tab: Tab) => void;
  /** An earlier screen that V6 has no place for (05-DECISIONS section 3), for example Support. */
  earlier: (screen: EarlierScreen, params?: Params) => void;
  /** The short V6 confirmation at the bottom, gone after 2.3 seconds. */
  /** `ms`: longer than V6's 2.3 seconds, for words that ask the coach to do something. 'stays': something failed, so it stands there until the coach dismisses it or leaves the screen (QA-DEF-15083); what comes back takes it away, for the next try. */
  toast: (message: string, ms?: number | 'stays') => (() => void) | void;
  /** Opens Record anything over this screen (V6.6, sheets.ts). The coach's place and unsaved work under it stay. */
  record: (ask?: RecordAsk) => void;
  /** Opens the class review over this screen. */
  review: (ask?: ReviewAsk) => void;
  /** The red dot on the bell (V6-R-02). The lane that knows what waits sets it. */
  waiting: boolean; setWaiting: (on: boolean) => void;
  /** Unsaved work on this screen: leaving asks first. Use useUnsaved. */
  hold: (on: boolean) => void;
  /** A step back inside one screen: at once, or after the same question when there is unsaved work. */
  leave: (then: () => void) => void;
};
export const ShellContext = createContext<Shell | null>(null);
export function useShell(): Shell {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error('V6 screens open inside V6Shell');
  return shell;
}
/** While `dirty`, moving to another screen asks before the work is lost. */
export function useUnsaved(dirty: boolean) {
  const hold = useContext(ShellContext)?.hold; // a part that is also drawn outside the shell has nothing to hold
  useEffect(() => { hold?.(dirty); return () => hold?.(false); }, [dirty, hold]);
}
