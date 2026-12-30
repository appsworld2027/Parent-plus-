// Whose page this is. The browser holds one sign-in for all its windows, and the library takes the one of now for every request; a page still open for the coach before must ask and send nothing with it (S5-A4-17).
import { claims } from './claims';
type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
let shown: string | undefined;
/** undefined: nobody's yet, or no longer; then nothing is held back. */
export const showing = (user: string | undefined) => { shown = user; };
/** A request with somebody else's key does not leave. To the screen it is as without a connection, so what was typed stays where it is, under its own coach. */
export const onlyAsShown = (base: FetchLike, others: () => void): FetchLike => async (input, init) => {
  const key = new Headers(init?.headers ?? (typeof input === 'object' && 'headers' in input ? input.headers : undefined)).get('authorization')?.replace(/^Bearer /i, ''), sub = key && claims({ access_token: key })?.sub;
  if (shown && typeof sub === 'string' && sub !== shown) { others(); throw new TypeError('Failed to fetch'); }
  return base(input, init);
};
