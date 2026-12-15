// 9.13: system share sheet where supported, download on the web otherwise; a failure offers retry and "Copy link".
// Device capabilities are passed in (the UI entry builds them from the browser), so this file stays pure.
export type ShareCaps = {
  share?: (p: { text: string; url: string; title: string }) => Promise<void>;
  download?: (fileName: string, text: string) => Promise<void>;
  copy?: (text: string) => Promise<void>;
};
export type ShareOutcome = { ok: true; via: 'share' | 'download' | 'cancelled' } | { ok: false; reason: string; retry: true; copyLink: string };

export async function runShare(caps: ShareCaps, p: { text: string; url: string; title: string }): Promise<ShareOutcome> {
  const failed: ShareOutcome = { ok: false, reason: 'Could not share. Try again or copy the link.', retry: true, copyLink: p.url };
  try {
    if (caps.share) { await caps.share(p); return { ok: true, via: 'share' }; }
    if (caps.download) { await caps.download('share-message.txt', p.text); return { ok: true, via: 'download' }; }
    return failed;
  } catch (e) {
    return (e as { name?: string } | null)?.name === 'AbortError' ? { ok: true, via: 'cancelled' } : failed;
  }
}

export async function copyLink(caps: ShareCaps, url: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const failed = { ok: false as const, reason: 'Could not copy. Select the link and copy it yourself.' };
  if (!caps.copy) return failed;
  try { await caps.copy(url); return { ok: true }; } catch { return failed; }
}
