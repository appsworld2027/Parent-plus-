// FB19 C18 (PROVISIONAL): the coach's own profile photo for the "Make it yours" screen. Self only: it is shown on this screen, never on the
// public coach page or to parents. No new bucket and no database column: the photo is kept on this device (localStorage on web, in a small
// key per coach), after the shared photo rules (src/creative preparePhoto: JPEG, PNG or WebP, 2 MB, metadata stripped). A shared,
// cross-device copy needs an additive column and is parked (see UNDERSTANDING.md, C18).
// Camera and Gallery: on the web a file input (the camera one carries the capture attribute); on a phone expo-image-picker.
import { Platform } from 'react-native';
import { preparePhoto, uploadBytes } from '../creative';

export type AvatarPhotoStore = { get: () => Promise<string | null>; set: (dataUrl: string) => Promise<void>; clear: () => Promise<void> };
export type AvatarPhotoPicker = { camera: () => Promise<Uint8Array | null>; gallery: () => Promise<Uint8Array | null> };

export const PHOTO_ERROR = 'That file is not a photo we can use. Choose a JPEG, PNG or WebP photo under 2 MB.';

const toBase64 = (b: Uint8Array) => { let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(bin); };

// Bytes -> data URL through the shared photo rules; null when the file is not an accepted photo.
export function photoDataUrl(bytes: Uint8Array): string | null {
  const r = preparePhoto(bytes);
  return r.ok ? `data:${r.photo.mime};base64,${toBase64(uploadBytes(r.photo))}` : null;
}

const key = (userId: string) => `pp.avatarPhoto.${userId}`;
export function deviceAvatarPhotoStore(userId: string): AvatarPhotoStore {
  const ls = () => (globalThis as { localStorage?: Storage }).localStorage;
  return {
    get: async () => { try { const v = ls()?.getItem(key(userId)); return typeof v === 'string' && v.startsWith('data:image/') ? v : null; } catch { return null; } },
    set: async v => { const l = ls(); if (!l) throw new Error('no storage'); l.setItem(key(userId), v); },
    clear: async () => { try { ls()?.removeItem(key(userId)); } catch { /* nothing stored */ } },
  };
}

function webFile(capture: boolean): Promise<Uint8Array | null> {
  return new Promise(resolve => {
    try {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp';
      if (capture) input.setAttribute('capture', 'user');
      input.onchange = async () => { const f = input.files?.[0]; resolve(f ? new Uint8Array(await f.arrayBuffer()) : null); };
      input.oncancel = () => resolve(null);
      input.click();
    } catch { resolve(null); }
  });
}
async function nativeBytes(camera: boolean): Promise<Uint8Array | null> {
  try {
    const ImagePicker = await import('expo-image-picker');
    if (camera) { const perm = await ImagePicker.requestCameraPermissionsAsync(); if (!perm.granted) return null; }
    const opts = { mediaTypes: ['images' as const], allowsEditing: false, quality: 1, exif: false };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const uri = !r.canceled ? r.assets?.[0]?.uri : null; if (!uri) return null;
    const res = await fetch(uri); return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  } catch { return null; }
}
export const deviceAvatarPhotoPicker: AvatarPhotoPicker = Platform.OS === 'web'
  ? { camera: () => webFile(true), gallery: () => webFile(false) }
  : { camera: () => nativeBytes(true), gallery: () => nativeBytes(false) };
