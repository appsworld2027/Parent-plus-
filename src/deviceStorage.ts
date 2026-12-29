import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createSessionStorage } from './auth/storage';
import { RESET_DUE_KEY, webSessionScope } from './auth/sessionPolicy';
import { appConfig } from './config';

// In a browser it belongs to one tab and goes with it, except for the note of an unfinished password reset, which stays as long as the sign-in does.
const area = (key: string) => (key === RESET_DUE_KEY || key.startsWith(`${RESET_DUE_KEY}.`)) && webSessionScope(appConfig.environment, process.env.EXPO_PUBLIC_WEB_PERSIST_SESSION) === 'persistent' ? globalThis.localStorage : globalThis.sessionStorage;

// Private local app metadata uses the same chunk/commit mechanism as sessions,
// under separate keys. This is device persistence, not backend/offline sync.
export const deviceStorage = createSessionStorage(Platform.OS === 'web' ? {
  getItem: async key => area(key).getItem(key),
  setItem: async (key, value) => { area(key).setItem(key, value); },
  removeItem: async key => { area(key).removeItem(key); },
} : {
  getItem: key => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: key => SecureStore.deleteItemAsync(key),
});
