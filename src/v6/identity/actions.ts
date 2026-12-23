// Publishing, sharing and files. The rules are the earlier engines'; only public text and the page link ever leave the app (A8).
import { Share } from 'react-native';
import { savePage, loadChildNames, publishPage, PublishRefused, setBatchOnPage, unpublishPage } from '../../coachpage/service';
import { editorErrors } from '../../coachpage/pageEditor';
import type { AssetSnapshot } from '../../creative';
import { makeFiles, saveFile, type ShareFileKind } from '../../creative/ui';
import { learnerTokens } from '../../coachpage/validate';
import type { CoachTheme } from '../../identity';
import { copyLink, runShare, type ShareCaps } from '../../sharing';
import type { Identity } from './useIdentity';

export type Published = { ok: true } | { ok: false; fields: string[] } | { ok: false };

/** Publishes what the coach is looking at. Fills only empty fields: what the coach typed earlier is never replaced. */
export async function publish(data: Identity, library: { activity: string; about: string }): Promise<Published> {
  try {
    const names = await loadChildNames(); // never publish without knowing which names to keep off
    const was = data.my.v1, values = { ...was, activity: was.activity.trim() || library.activity, about: was.about.trim() || library.about };
    // Age group and area may be left out (V6-R-37; the database allows both blank): the page then says nothing about them.
    const fields = Object.keys(editorErrors(values, data.my.v2, names)).filter(k => !((k === 'age_group' || k === 'area') && !values[k].trim()));
    if (fields.length) return { ok: false, fields };
    if (values.activity !== was.activity || values.about !== was.about) await savePage(values);
    for (const b of data.adds) await setBatchOnPage(b.id, true, b.page_seats);
    await publishPage();
    return { ok: true };
  } catch (e) { return e instanceof PublishRefused ? { ok: false, fields: Object.keys(e.fieldErrors) } : { ok: false }; }
}
/** A live page takes in new classes by itself: guests read class times straight from the classes, so the link and QR stay as they are. */
export async function showNewClasses(data: Identity) {
  try { for (const b of data.adds) await setBatchOnPage(b.id, true, b.page_seats); return true; } catch { return false; }
}
export async function unpublish() { try { await unpublishPage(); return true; } catch { return false; } }

type Nav = { share?: (d: unknown) => Promise<void>; canShare?: (d: unknown) => boolean; clipboard?: { writeText?: (t: string) => Promise<void> } };
const nav = () => (globalThis as { navigator?: Nav }).navigator;
/** The phone's own share sheet and clipboard, where there are any. */
function caps(): ShareCaps {
  const n = nav(), web = typeof document !== 'undefined';
  return {
    share: n?.share ? p => n.share!(p) : web ? undefined : async p => { await Share.share({ message: p.text }); },
    copy: n?.clipboard?.writeText ? t => n.clipboard!.writeText!(t) : web ? undefined : async t => { await Share.share({ message: t }); },
  };
}
export const copy = async (url: string) => (await copyLink(caps(), url)).ok;
/** The link with a short line, through the system share sheet; without one, copied. */
export async function shareLink(url: string, title: string): Promise<'shared' | 'copied' | 'failed'> {
  const r = await runShare(caps(), { text: `${title}: ${url}`, url, title });
  if (r.ok) return 'shared';
  return (await copy(url)) ? 'copied' : 'failed';
}

export type FileKind = ShareFileKind;
/** Makes the file for a format and hands it to the phone. 'none': nothing was made. */
export async function shareFile(kind: FileKind, snap: AssetSnapshot, theme: CoachTheme, origin: string): Promise<'shared' | 'saved' | 'none'> {
  try {
    const files = await makeFiles(kind, snap, theme, { learnerTokens: learnerTokens(await loadChildNames()), pageOrigin: origin });
    if (!files.length) return 'none';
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
