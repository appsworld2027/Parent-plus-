// What this phone remembers of them. On the web it outlives the tab, as in ../today/useToday.ts.
import { Platform } from 'react-native';
import { deviceStorage } from '../../deviceStorage';
import { createOffRead } from './offClasses';

export const offRead = createOffRead(Platform.OS === 'web' ? { getItem: async k => globalThis.localStorage.getItem(k), setItem: async (k, v) => { globalThis.localStorage.setItem(k, v); } } : deviceStorage);
