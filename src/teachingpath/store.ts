import { emptyPath, validateStages, type Stage, type TeachingPath } from './path';
// Device-only storage (B2). Parents cannot see anything stored here; the database copy and parent read come in B3.
export type KV = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };
export const pathKey = (academy: string, batch: string) => `teachingpath:v1:${academy}:${batch}`;
const isStage = (s: any): s is Stage => !!s && typeof s.name === 'string' && typeof s.when === 'string' && Array.isArray(s.acts) && Array.isArray(s.signs) && [...s.acts, ...s.signs].every(x => typeof x === 'string');
const okStages = (v: unknown) => Array.isArray(v) && v.every(isStage);
// A read failure throws (the card then refuses to save over data it could not read). Damaged text is copied aside before anything can overwrite it.
export async function loadPath(kv: KV, academy: string, batch: string): Promise<TeachingPath> {
  let raw: string | null;
  try { raw = await kv.getItem(pathKey(academy, batch)); } catch { throw new Error('Teaching path unreadable'); }
  if (!raw) return emptyPath(batch);
  const damaged = async () => { try { await kv.setItem(pathKey(academy, batch) + ':damaged', raw!); } catch { /* best effort */ } return emptyPath(batch); };
  let p: any; try { p = JSON.parse(raw); } catch { return damaged(); }
  if (p?.batchId !== batch || !Array.isArray(p.versions)) return damaged();
  if (p.draft !== null && !(typeof p.draft?.source === 'string' && okStages(p.draft.stages))) return damaged();
  const vs = p.versions as any[];
  if (!vs.every((v, i) => Number.isInteger(v?.version) && typeof v.approvedAt === 'string' && okStages(v.stages) && validateStages(v.stages) === null && (i === 0 || v.version > vs[i - 1].version))) return damaged();
  return { batchId: batch, draft: p.draft === null ? null : { stages: p.draft.stages, source: p.draft.source }, versions: vs.map(v => ({ version: v.version, stages: v.stages, approvedAt: v.approvedAt, ...(v.shared === true ? { shared: true } : {}) })) };
}
export async function savePathLocal(kv: KV, academy: string, p: TeachingPath): Promise<void> { await kv.setItem(pathKey(academy, p.batchId), JSON.stringify(p)); }
