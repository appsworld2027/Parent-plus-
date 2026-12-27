// Publishing, sharing and files. The rules are the earlier engines'; only public text and the page link ever leave the app (A8).
import { Share } from 'react-native';
import { refFromPath } from '../../coachpage/pageV2';
import { loadMyPage, loadPublicPageV2, savePage, loadChildNames, publishPage, PublishRefused, setBatchOnPage, unpublishPage } from '../../coachpage/service';
import { publishable, replacedWords, unconfirmed } from './facts';
import { pageQr, renderAsset, withoutNamed, type AssetKind, type AssetSnapshot } from '../../creative';
import { brochureFile, pictureName, saveFile, type MadeFile } from '../../creative/ui';
import type { CoachTheme } from '../../identity';
import { always } from '../../ui/v6/still';
import { copyLink, runShare, type ShareCaps } from '../../sharing';
import { drawPicture, type Art, type Picture } from './art';
import { seen } from '../shell/seen';
import type { Identity } from './useIdentity';

export type Published = { ok: false; /** The coach had gone back before the page was published. */ left: true } | { ok: true; /** The coach's own words that could not be shown. */ replaced: string[] } | { ok: false; fields: string[] } | { ok: false; /** No answer came, and the page could not be read again. */ unknown?: true; /** The coach's e-mail address is not confirmed. */ unconfirmed?: true };
/** Only the database itself gives a reason with a code, and then nothing was changed. Anything else may have been carried out. */
const refused = (e: unknown) => { const code = (e as { code?: unknown } | null)?.code; return typeof code === 'string' && !!code; };
/** Does this address open nothing for a parent now? Only a clear answer counts; an address that cannot be read in time is taken as it was. It counts no visit. */
export async function pageGone(url: string, within = 4000): Promise<boolean> {
  const ref = refFromPath(new URL(url).pathname); if (!ref) return false; let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([loadPublicPageV2(ref).then(p => p === null), new Promise<false>(done => { timer = setTimeout(() => done(false), within); })]); } catch { return false; } finally { clearTimeout(timer); }
}
/** After a lost answer: did the page get there? null: it cannot be read. */
const became = async (status: 'shared' | 'off') => { try { return (await loadMyPage()).status === status; } catch { return null; } };

/** Publishes what the coach is looking at. Words typed earlier are kept, unless they cannot be shown: then they are replaced or left out, and named back to the coach. */
export async function publish(data: Identity, library: { activity: string; about: string }, still: () => boolean = always): Promise<Published> {
  let replaced: string[] = [];
  try {
    const names = await loadChildNames(); // never publish without knowing which names to keep off
    if (!still()) return { ok: false, left: true };
    const was = data.my.v1, values = publishable(was, library, names); replaced = replacedWords(was, values);
    // Older free text (experience, programmes, page address) is the server's to leave out (candidate 202612232010).
    if (Object.keys(values).some(k => values[k as keyof typeof values] !== was[k as keyof typeof was])) await savePage(values);
    for (const b of data.adds) await setBatchOnPage(b.id, true, b.page_seats);
    if (!still()) return { ok: false, left: true }; // what was written so far is the coach's own draft
    await publishPage();
    return { ok: true, replaced };
  } catch (e) {
    if (e instanceof PublishRefused) return { ok: false, fields: Object.keys(e.fieldErrors) };
    if (unconfirmed(e)) return { ok: false, unconfirmed: true };
    const live = refused(e) ? false : await became('shared');
    return live ? { ok: true, replaced } : live === null ? { ok: false, unknown: true } : { ok: false };
  }
}
/** A live page takes in new classes by itself: guests read class times straight from the classes, so the link and QR stay as they are. */
export async function showNewClasses(data: Identity) {
  try { for (const b of data.adds) await setBatchOnPage(b.id, true, b.page_seats); return true; } catch { return false; }
}
/** null: no answer came, and the page could not be read again. */
export async function unpublish(): Promise<boolean | null | 'unconfirmed'> { try { await unpublishPage(); return true; } catch (e) { return unconfirmed(e) ? 'unconfirmed' : refused(e) ? false : became('off'); } }

type Nav = { share?: (d: unknown) => Promise<void>; canShare?: (d: unknown) => boolean; clipboard?: { writeText?: (t: string) => Promise<void> } };
const nav = () => (globalThis as { navigator?: Nav }).navigator;
/** The phone's own share sheet and clipboard, where there are any. The phone app has no clipboard of its own: there the link goes through the share sheet, and nothing says "copied" (QA-DEF-14614). */
function caps(): ShareCaps {
  const n = nav(), web = typeof document !== 'undefined';
  return {
    share: n?.share ? p => n.share!(p) : web ? undefined : async p => { await Share.share({ message: p.text }); },
    copy: n?.clipboard?.writeText ? t => n.clipboard!.writeText!(t) : undefined,
  };
}
/** What the last Publish had to leave out of the coach's own words, for Your page to say after the celebration (section 4.1). */
let leftOut: string[] = []; seen.onForget(() => { leftOut = []; });
export const notedLeftOut = (now?: string[]): string[] => (now ? (leftOut = now) : leftOut);
export const copy = async (url: string) => (await copyLink(caps(), url)).ok;
/** The link with a short line, through the system share sheet; without one, copied. */
export async function shareLink(url: string, title: string): Promise<'shared' | 'copied' | 'failed'> {
  const r = await runShare(caps(), { text: `${title}: ${url}`, url, title });
  if (r.ok) return 'shared';
  return (await copy(url)) ? 'copied' : 'failed';
}

export type FileKind = 'brochure' | 'card' | 'qr' | 'wa' | 'creative' | 'story';
/** `as`: the engine's kind whose rules decide. The QR code prints no fact at all, so only the rules of the code itself (pageQr) apply. */
const PICTURES: Record<Exclude<FileKind, 'brochure'>, { is: Picture; as?: AssetKind }[]> = { qr: [{ is: 'qr' }], card: [{ is: 'card', as: 'card' }], creative: [{ is: 'poster', as: 'poster' }], story: [{ is: 'story', as: 'poster' }], wa: [{ is: 'dp', as: 'dp' }, { is: 'group', as: 'group' }] };
/** The pictures of a format as its screen shows them. The engine's own rules come first and decide alone: a live page, the children's names, contact details, the page address, readable colours. */
async function pictures(kind: Exclude<FileKind, 'brochure'>, snap: AssetSnapshot, theme: CoachTheme, ctx: { learnerTokens: string[]; pageOrigin: string }, art: Omit<Art, 'qr'>): Promise<MadeFile[]> {
  const code = pageQr(snap, 'plain', { ...theme, base: art.c.qr }, ctx.pageOrigin, 114 * 3, ctx.learnerTokens), files: MadeFile[] = [];
  if (!code.ok || !PICTURES[kind].every(p => !p.as || renderAsset(p.as, snap, theme, ctx).ok)) return [];
  for (const p of PICTURES[kind]) { const blob = await drawPicture(p.is, { ...art, qr: code.svg }); if (!blob) return []; files.push({ name: pictureName(p.is), blob }); }
  return files;
}
/** The details a file can be refused for, under the page's own names. Those of ON_PAGE can be changed on the page (Correct.tsx). `about` is the library's and stops nothing. */
const ON_PAGE = { area: 'area', ageGroup: 'age_group', feeText: 'price_note' } as const, ELSEWHERE = { activity: 'activity', coachName: 'name' } as const, DETAIL = { ...ON_PAGE, ...ELSEWHERE };
/** The brochure's title holds the subject, its second line the name. */
const HOLDS = new Map<string, keyof typeof ELSEWHERE>([['title', 'activity'], ['by', 'coachName']]);
export type Unfit = { /** This detail may not be shown in public, so nothing was made (src/creative/guard.ts); trying again cannot help. */ unfit: typeof DETAIL[keyof typeof DETAIL]; /** The page has a field for it. */ onPage: boolean };
/** Makes the file for a format. 'none': it could not be made. */
export async function makeFile(kind: FileKind, asked: AssetSnapshot, theme: CoachTheme, origin: string, art: Omit<Art, 'qr'>): Promise<MadeFile[] | 'none' | Unfit> {
  try {
    const ctx = { learnerTokens: await loadChildNames(), pageOrigin: origin }, snap = withoutNamed(asked, ctx.learnerTokens), files = kind === 'brochure' ? await brochureFile(snap, theme, ctx) : await pictures(kind, snap, theme, ctx, art);
    if (files.length || kind === 'qr') return files.length ? files : 'none'; // the QR code prints no detail that could stand in the way
    const why = renderAsset('card', snap, theme, ctx), field = !why.ok && why.reason === 'unsafe_text' ? HOLDS.get(why.field) ?? why.field : undefined;
    return field && field in DETAIL ? { unfit: DETAIL[field as keyof typeof DETAIL], onPage: field in ON_PAGE } : 'none';
  } catch { return 'none'; }
}
/** Gives files that are ready to the phone: its share sheet, else they are saved. Called in the tap itself, the sheet opens in Safari too. */
export async function handOver(files: MadeFile[]): Promise<'shared' | 'saved' | 'none'> {
  try {
    const n = nav();
    if (n?.share && typeof File !== 'undefined') {
      const data = { files: files.map(f => new File([f.blob], f.name, { type: f.blob.type })) };
      if (n.canShare?.(data)) {
        try { await n.share(data); return 'shared'; } catch (e) { if ((e as Error)?.name === 'AbortError') return 'shared'; }
      }
    }
    return files.map(saveFile).every(Boolean) ? 'saved' : 'none';
  } catch { return 'none'; }
}
/** Makes the file for a format and hands it to the phone. 'none': nothing was made. */
export async function shareFile(kind: FileKind, asked: AssetSnapshot, theme: CoachTheme, origin: string, art: Omit<Art, 'qr'>, /** Reading the names and drawing takes seconds: is the coach still there? */ still: () => boolean = always): Promise<'shared' | 'saved' | 'none' | 'left' | Unfit> {
  const files = await makeFile(kind, asked, theme, origin, art); return !Array.isArray(files) ? files : !still() ? 'left' : handOver(files);
}
