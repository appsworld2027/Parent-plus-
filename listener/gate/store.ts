// The gate's own small store over the safe store of the phone, which takes only short values: a long one is cut into pieces.
// Two sets of pieces, a and b: the new value goes into the set that is not in use, then the head names it. Closed in between, the old value is still whole.
export type Safe = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };
const SIZE = 1500, HEAD = /^([ab]):(\d{1,3})$/;
export function createStore(safe: Safe): Safe {
  const place = (key: string, set: string, i: number) => `${key}.${set}.${i}`, headOf = async (key: string) => HEAD.exec(await safe.getItem(key) ?? '');
  /** From the last piece to the first, so that an interrupted emptying leaves no hole and the next one finds the rest. */
  async function empty(key: string, set: string, from = 0) { let n = from; while (await safe.getItem(place(key, set, n)) !== null) n++; while (n > from) await safe.removeItem(place(key, set, --n)); }
  return {
    async getItem(key) {
      const head = await headOf(key); if (!head) return null;
      const all = await Promise.all(Array.from({ length: Number(head[2]) }, (_, i) => safe.getItem(place(key, head[1], i)))); if (all.some(p => p === null)) return null;
      try { return decodeURIComponent(all.join('')); } catch { return null; }
    },
    async setItem(key, value) {
      const old = (await headOf(key))?.[1] ?? 'b', next = old === 'a' ? 'b' : 'a', text = encodeURIComponent(value), count = Math.ceil(text.length / SIZE);
      for (let i = 0; i < count; i++) await safe.setItem(place(key, next, i), text.slice(i * SIZE, (i + 1) * SIZE));
      await safe.setItem(key, `${next}:${count}`); await empty(key, next, count); await empty(key, old);
    },
    /** When the phone refuses to remove the head it is made empty, so that nothing is read after a restart. It still fails: the pieces are there, and the person must be told. */
    async removeItem(key) { try { await safe.removeItem(key); } catch (e) { await safe.setItem(key, ''); throw e; } await empty(key, 'a'); await empty(key, 'b'); },
  };
}
