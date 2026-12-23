// The one signed-in coach's look service, wired to the account and the phone.
import { useSyncExternalStore } from 'react';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { lookBackend } from './backend';
import { createLookService } from './service';

export const looks = createLookService({ backend: userId => lookBackend(supabase!, userId), cache: deviceStorage });
globalThis.addEventListener?.('online', () => looks.retry());
export const useSaveState = () => useSyncExternalStore(looks.subscribe, () => looks.state().save, () => looks.state().save);
