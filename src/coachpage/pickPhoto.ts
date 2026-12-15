// W3.2 (8.08): choose a photo from the device library and return its bytes for the photo rules (src/creative preparePhoto strips the metadata).
// No editing or re-encoding here: the picker returns the original file so the format check sees what the coach chose. Null on cancel or any failure.

export async function pickPhotoBytes(): Promise<Uint8Array | null> {
  try {
    const ImagePicker = await import('expo-image-picker'); // loaded on first use, so screens that only render the editor never load the native module
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1, exif: false });
    const uri = !r.canceled ? r.assets?.[0]?.uri : null; if (!uri) return null;
    const res = await fetch(uri); if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch { return null; }
}
