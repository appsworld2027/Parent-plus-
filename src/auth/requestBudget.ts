// How long the app waits for one request before giving up, so a disconnected screen can recover.
// QA-DEF-2701: voice-draft gets 45 s because the server may spend up to 40 s transcribing (contract S-24).
export function requestBudgetMs(url: string): number {
  if (url.endsWith('/functions/v1/scan-roster')) return 65_000;
  if (url.endsWith('/functions/v1/voice-draft')) return 45_000;
  if (url.includes('/storage/v1/object/parentplus-class-media/')) return 90_000;
  return 15_000;
}
