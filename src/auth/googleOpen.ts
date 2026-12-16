import { Linking, Platform } from 'react-native';
// Web leaves the page for the provider; native opens the system browser and returns by the app's own link.
export const openExternal = async (url: string): Promise<void> => {
  if (Platform.OS === 'web') { globalThis.location.assign(url); return; }
  await Linking.openURL(url);
};
