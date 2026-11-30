import { Platform, Share } from 'react-native';
// Hands a text file to the person: a download on the web, the share sheet on a phone. Returns false when the platform refuses.
export async function deliverFile(name: string, content: string, mime = 'text/csv'): Promise<boolean> {
  try {
    if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` })); const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); return true;
    }
    await Share.share({ message: content, title: name }); return true;
  } catch { return false; }
}
