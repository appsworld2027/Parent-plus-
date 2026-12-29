// "Download original": only a sound the coach recorded as audio, or a sound file or PDF that was the coach's own file already (10-V6.6-CHANGES section 5). Never a photo, a video or the sound of a video: nothing of those is given here.
import { Platform } from 'react-native';

const ENDING: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/aac': 'aac', 'application/pdf': 'pdf' };
export const fileName = (name: string, type: string): string => { const ending = ENDING[type.split(';')[0].trim().toLowerCase()], clean = name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').trim() || 'recording'; return !ending || /\.[a-z0-9]{2,4}$/i.test(clean) ? clean : `${clean}.${ending}`; };
export function download(file: Blob, name: string): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || /^(video|image)\//i.test(file.type)) return false;
  const a = document.createElement('a'), uri = URL.createObjectURL(file); a.href = uri; a.download = fileName(name, file.type); a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(uri), 10_000); return true;
}
