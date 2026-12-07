// How long the app waits for one request before giving up, so a disconnected screen can recover.
// QA-DEF-2701: voice-draft gets 45 s because the server may spend up to 40 s transcribing (contract S-24).
export function requestBudgetMs(url: string): number {
  if (url.endsWith('/functions/v1/scan-roster')) return 65_000;
  if (url.endsWith('/functions/v1/voice-draft')) return 45_000;
  if (url.includes('/storage/v1/object/parentplus-class-media/')) return 90_000;
  return 15_000;
}

type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
const noBody = new Set([101, 103, 204, 205, 304]);
// QA-DEF-4101: the budget covers the whole answer. The body is read inside the budget and handed back as a
// buffered Response, so a reply whose headers arrive but whose body stalls is aborted instead of hanging forever.
// Caller aborts are still honoured; `observe` sees every answer (used for the session-ended signal, QA-DEF-3801).
export function boundedFetch(base: FetchLike, budget: (url: string) => number = requestBudgetMs, observe?: (url: string, status: number) => void): FetchLike {
  return async (input, init) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (init?.signal?.aborted) controller.abort();
    init?.signal?.addEventListener('abort', abort);
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const timer = setTimeout(abort, budget(url));
    try {
      const response = await base(input, { ...init, signal: controller.signal });
      observe?.(url, response.status);
      const body = noBody.has(response.status) ? null : await response.arrayBuffer();
      return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    } finally { clearTimeout(timer); init?.signal?.removeEventListener('abort', abort); }
  };
}
