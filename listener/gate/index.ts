// The gate as the app uses it: public address and key of the app, the phone's safe store, the phone's own fetch.
import * as SecureStore from 'expo-secure-store';
import publicClient from '../../config/public-client.json';
import type { Gate } from '../core/types';
import { createGate } from './gate';
import { createStore } from './store';

export const gate: Gate = createGate({
  url: publicClient.supabaseUrl, key: publicClient.supabasePublishableKey, fetch: (input, init) => fetch(input, init),
  store: createStore({ getItem: k => SecureStore.getItemAsync(k), setItem: (k, v) => SecureStore.setItemAsync(k, v), removeItem: k => SecureStore.deleteItemAsync(k) }),
});
export { SendPiece } from './SendPiece';
export { CLOUD_EARS, isCloudEar, mostSeconds } from './ears';
export { say } from './words';
