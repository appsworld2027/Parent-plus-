import '../start/polyfills';
import { boundedFetch, requestBudgetMs } from './requestBudget';
import { createClient } from '@supabase/supabase-js';
import { tellingWrites } from './writes';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { appConfig } from '../config';
import { createSessionStorage, createWebAuthStorage } from './storage';
import { webSessionScope } from './sessionPolicy';
import { settleSignIn } from './keptSignIn';
import { isSessionRejected, reportSessionRejected } from './sessionSignals';

// Native auth stays in SecureStore. Web sessions stay in this browser (sessionPolicy.ts); expiring
// email-link proofs are shared within this browser origin for new-tab callbacks.
const storageKey=appConfig.url?`sb-${new URL(appConfig.url).hostname.split('.')[0]}-auth-token`:'sb-unconfigured-auth-token';
// auth-js broadcasts full sessions on its storageKey channel. A per-document
// channel prevents another tab's account/recovery state replacing this tab's UI.
// The adapter maps persisted keys back to the stable project key, so reloads and
// already-signed-in tabs retain their own sessions. This ID is not a credential.
const clientStorageKey=Platform.OS==='web'?`${storageKey}-context-${globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random()}`}`:storageKey;
// The founder's yes of 29 Dec 2026: the sign-in outlives the page. Only the automated tests keep one per tab.
const stays = Platform.OS === 'web' && webSessionScope(appConfig.environment, process.env.EXPO_PUBLIC_WEB_PERSIST_SESSION) === 'persistent';
if (stays) settleSignIn({ get kept() { return globalThis.localStorage; }, get tab() { return globalThis.sessionStorage; }, key: storageKey });
const tabArea = () => stays ? globalThis.localStorage : globalThis.sessionStorage;
const storage = Platform.OS === 'web' ? createWebAuthStorage({
  getItem: async key => tabArea().getItem(key),
  setItem: async (key, value) => { tabArea().setItem(key, value); },
  removeItem: async key => { tabArea().removeItem(key); },
}, {
  getItem: async key => globalThis.localStorage.getItem(key),
  setItem: async(key,value) => {globalThis.localStorage.setItem(key,value);},
  removeItem: async key => {globalThis.localStorage.removeItem(key);},
},clientStorageKey,{projectStorageKey:storageKey}) : createSessionStorage({
  getItem: key => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: key => SecureStore.deleteItemAsync(key),
});

// All feature services share this client. No `lock`: the SDK itself lets all who ask share one refresh and drops one that a sign-out
// overtook (since 2.107; QA-DEF-15045, tests/auth-lockless.test.ts). Public config grants no
// owner privileges: Supabase verifies the session and database access policies.
export const supabase = appConfig.configured ? createClient(appConfig.url!, appConfig.publishableKey!, {
  auth: { storage, storageKey:clientStorageKey, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce',
    // An e-mail link opens in a new tab, which finds its proof only by the id in the link; the SDK leaves the id out unless asked.
    // Web only: the phone app keeps one proof per device, and its exact addresses on Supabase's list refuse anything extra.
    experimental: { appendPkceFlowIdToRedirects: Platform.OS === 'web' } },
  global: {
    // Bound each request, body included, so a disconnected screen can recover (QA-DEF-4101). Caller aborts are honoured.
    fetch: boundedFetch(tellingWrites((input, init) => fetch(input, init)), requestBudgetMs, (url, status) => { if (isSessionRejected(url, status)) reportSessionRejected(); }), // QA-DEF-3801
  },
}) : null;

export function authRedirect(recovery = false, module?: 'coach' | 'parent') {
  let parentReturn=module==='parent';
  if (Platform.OS === 'web') {
    parentReturn=parentReturn||(!module&&globalThis.location.pathname.startsWith('/parent'));
    try { if (parentReturn) globalThis.sessionStorage.setItem('parentplus.auth.return-module','parent'); else globalThis.sessionStorage.removeItem('parentplus.auth.return-module'); } catch { /* Login remains available if return intent cannot persist. */ }
  }
  const root = Platform.OS === 'web' ? `${globalThis.location.origin}/auth` : 'parentplus-coach://auth';
  // Module is navigation intent only. Authentication still requires the verified
  // email code; a new email tab cannot read the requesting tab's session intent.
  return `${root}/${recovery ? 'recovery' : 'callback'}${Platform.OS==='web'?`?module=${parentReturn?'parent':'coach'}`:''}`;
}
