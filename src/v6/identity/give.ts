// The page's link, copied or handed to the phone's share sheet. Safari allows both only in the tap itself, never after waiting for the network (C1). So the link goes first; the page is read meanwhile, and only then is anything said.
import { copy, pageGone, shareLink } from './actions';

const clipboard = () => !!(globalThis as { navigator?: { clipboard?: { writeText?: unknown } } }).navigator?.clipboard?.writeText;
/** 'closed': the page is no longer open to parents, whatever happened to the link (QA-DEF-15003). */
export async function giveLink(url: string, title: string): Promise<'copied' | 'shared' | 'failed' | 'closed'> {
  const given = clipboard() ? copy(url).then(ok => (ok ? 'copied' as const : shareLink(url, title))) : shareLink(url, title), gone = pageGone(url), did = await given;
  return await gone ? 'closed' : did;
}
