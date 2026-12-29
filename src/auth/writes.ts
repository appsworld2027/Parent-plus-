// Tells who listens that this phone is changing something on the server, whichever screen does it: when the request leaves (it may arrive without an answer) and when it is over. Nothing of the request is kept.
type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
export type Write = { /** The table, or the database function. */ name: string; rpc: boolean; body: string };
const hearing = new Set<(w: Write) => void>();
export const onWrite = (h: (w: Write) => void) => { hearing.add(h); return () => { hearing.delete(h); }; };
/** null: it only reads, or is not a request to the database's tables and functions. */
export function writeOf(url: string, method = 'GET', body: unknown = ''): Write | null {
  const at = /\/rest\/v1\/(rpc\/)?([a-z_0-9]+)/.exec(url); if (!at || /^(GET|HEAD)$/i.test(method)) return null;
  return { name: at[2], rpc: !!at[1], body: typeof body === 'string' ? body : '' };
}
export const tellingWrites = (base: FetchLike): FetchLike => async (input, init) => {
  const write = writeOf(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, init?.method, init?.body), tell = () => { if (write) hearing.forEach(h => h(write)); };
  tell(); try { return await base(input, init); } finally { tell(); }
};
