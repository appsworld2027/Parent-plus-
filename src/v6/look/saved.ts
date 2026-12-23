// The one signed-in coach's look service, wired to the account and the phone.
import { useSyncExternalStore } from 'react';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { lookBackend } from './backend';
import { createLookService } from './service';

export const looks = createLookService({ backend: userId => lookBackend(supabase!, userId), cache: deviceStorage });
globalThis.addEventListener?.('online', () => looks.retry());
// Any way of signing out, this device or all devices, a session that ended, or an app opened with no sign-in stored (SO-01).
// For the last one the event alone is not enough: without a connection it also says "nobody" for a stored sign-in that could not be renewed
// (older than an hour). Only getSession() without a session and without an error means that nobody is signed in, as in src/auth/AuthProvider.tsx.
supabase?.auth?.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') void looks.forget();
  // Asked outside this callback: the library holds its own lock while it calls.
  if (event === 'INITIAL_SESSION' && !session) setTimeout(() => { void supabase!.auth.getSession().then(({ data, error }) => { if (!data.session && !error) return looks.forget(); }).catch(() => undefined); }, 0);
});
export const useSaveState = () => useSyncExternalStore(looks.subscribe, () => looks.state().save, () => looks.state().save);
