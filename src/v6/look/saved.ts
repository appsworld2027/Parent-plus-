// The one signed-in coach's look service, wired to the account and the phone.
import { useSyncExternalStore } from 'react';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { lookBackend } from './backend';
import { createLookService } from './service';

export const looks = createLookService({ backend: userId => lookBackend(supabase!, userId), cache: deviceStorage });
globalThis.addEventListener?.('online', () => looks.retry());
// Any way of signing out, this device or all devices, or a session that ended (SO-01).
supabase?.auth?.onAuthStateChange(event => { if (event === 'SIGNED_OUT') void looks.forget(); });
export const useSaveState = () => useSyncExternalStore(looks.subscribe, () => looks.state().save, () => looks.state().save);
