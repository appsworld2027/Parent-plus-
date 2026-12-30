import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { keptDriver } from './auth/keptSignIn';
import { createSessionStorage } from './auth/storage';
import { RESET_DUE_KEY, webSessionScope } from './auth/sessionPolicy';
import { appConfig } from './config';

// In a browser it belongs to one tab and goes with it, except for the note of an unfinished password reset, which lies beside the sign-in and stays as long (keptSignIn.ts).
const beside = keptDriver({ get kept() { return globalThis.localStorage; }, get tab() { return globalThis.sessionStorage; } });
const isBeside = (key: string) => key === RESET_DUE_KEY && Platform.OS === 'web' && webSessionScope(appConfig.environment, process.env.EXPO_PUBLIC_WEB_PERSIST_SESSION) === 'persistent';

// Private local app metadata uses the same chunk/commit mechanism as sessions,
// under separate keys. This is device persistence, not backend/offline sync.
const own = createSessionStorage(Platform.OS === 'web' ? {
  getItem: async key => globalThis.sessionStorage.getItem(key),
  setItem: async (key, value) => { globalThis.sessionStorage.setItem(key, value); },
  removeItem: async key => { globalThis.sessionStorage.removeItem(key); },
} : {
  getItem: key => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: key => SecureStore.deleteItemAsync(key),
});
const place = (key: string) => isBeside(key) ? beside : own;
export const deviceStorage: typeof own = { getItem: key => place(key).getItem(key), setItem: (key, value) => place(key).setItem(key, value), removeItem: key => place(key).removeItem(key) };
