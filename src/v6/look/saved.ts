// The one signed-in coach's look service, wired to the account and the phone.
import { useSyncExternalStore } from 'react';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { lookBackend } from './backend';
import { createLookService } from './service';

export const looks = createLookService({ backend: userId => lookBackend(supabase!, userId), cache: deviceStorage });
globalThis.addEventListener?.('online', () => looks.retry());
// Any way of signing out, this device or all devices, a session that ended, or an app opened with no session left (SO-01).
supabase?.auth?.onAuthStateChange((event, session) => { if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) void looks.forget(); });
export const useSaveState = () => useSyncExternalStore(looks.subscribe, () => looks.state().save, () => looks.state().save);
