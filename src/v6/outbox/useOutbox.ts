import { useSyncExternalStore } from 'react';
import { outbox } from './live';

/** What waits and what was refused, for the signed-in coach. */
export const useOutbox = () => useSyncExternalStore(outbox.subscribe, outbox.state, outbox.state);
/** Another text whenever what is kept of this kind (about this class, when `key` is given) was kept, sent or refused: read again. */
export const useKept = (kind: 'attendance' | 'students' | 'plan' | 'review' | 'capture' | 'tick', key?: string) => {
  const now = () => { const all = outbox.state().kept; return key === undefined ? Object.keys(all).filter(k => k.startsWith(`${kind} `)).map(k => all[k]).join() : all[`${kind} ${key}`] ?? ''; };
  return useSyncExternalStore(outbox.subscribe, now, now);
};
