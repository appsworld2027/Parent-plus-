// A shelf that forgets everything when the page closes: for tests and for looking at a screen.
import type { PhoneRow, Shelf } from './store';

export function memoryShelf(): Shelf & { all: Map<string, PhoneRow>; bytes: Map<string, ArrayBuffer> } {
  const all = new Map<string, PhoneRow>(), bytes = new Map<string, ArrayBuffer>();
  return {
    all, bytes, rows: async () => structuredClone([...all.values()]), sounds: async keys => keys.map(k => bytes.get(k)),
    change: async work => { const c = work(structuredClone([...all.values()])); c.drop?.forEach(k => all.delete(k)); c.dropSounds?.forEach(k => bytes.delete(k)); c.put?.forEach(r => all.set(r.key, structuredClone(r))); c.sounds?.forEach(([k, b]) => bytes.set(k, b.slice(0))); },
  };
}
