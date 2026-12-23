import { useSyncExternalStore } from 'react';
import { outbox } from './live';

/** What waits and what was refused, for the signed-in coach. */
export const useOutbox = () => useSyncExternalStore(outbox.subscribe, outbox.state, outbox.state);
/** Another text whenever the kept attendance of this class was kept, sent or refused: read again. */
export const useKeptAttendance = (session: string) => { const now = () => outbox.state().kept[`attendance ${session}`] ?? ''; return useSyncExternalStore(outbox.subscribe, now, now); };
