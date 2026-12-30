// Recordings that were cut off by a reload or a crash: found again, kept or deleted (VL-A-06).
import { LabFault, type DeviceStore } from '../store.ts';
import type { KeptRecording } from '../tab.ts';
import { samplesOf } from '../wav.ts';
import { NOT_SAID } from './kind.ts';
import { qualityOf } from './quality.ts';
import { lockOf } from './take.ts';

/** Rows without Stop that nobody is recording just now, here or in another window. A row without any sound is taken away. */
export async function cutOff(store: DeviceStore): Promise<{ row: KeptRecording; seconds: number }[]> {
  const open = (await store.all('recordings')).filter(r => !r.whole); if (!open.length) return [];
  let held = new Set<string | undefined>(); try { held = new Set((await navigator.locks.query()).held?.map(l => l.name)); } catch { /* an older browser: only this window can know */ }
  const out: { row: KeptRecording; seconds: number }[] = [];
  for (const row of open) { if (held.has(lockOf(row.id))) continue; const seconds = await store.seconds(row.id); if (seconds) out.push({ row, seconds }); else await store.remove('recordings', row.id); } return out;
}
/** Makes it a recording like any other. How much is missing at the end nobody knows, so it is said in words and not counted. */
export async function keepCut(store: DeviceStore, row: KeptRecording): Promise<void> {
  const q = qualityOf(samplesOf(await store.sound(row.id)), { missing: 0, asked: row.quality?.asked ?? NOT_SAID, on: row.quality?.on ?? NOT_SAID }); await store.put('recordings', { ...row, whole: true, quality: q });
}
export const noRoom = (e: unknown): boolean => e instanceof LabFault && e.code === 'NO_ROOM';
