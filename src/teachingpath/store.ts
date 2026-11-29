import { emptyPath, validateStages, type Stage, type TeachingPath } from './path';
// Device-only storage (B2). Parents cannot see anything stored here; the database copy and parent read come in B3.
export type KV = { getItem: (k: string) => Promise<string | null>; setItem: (k: string, v: string) => Promise<void>; removeItem: (k: string) => Promise<void> };
export const pathKey = (academy: string, batch: string) => `teachingpath:v1:${academy}:${batch}`;
const isStage = (s: any): s is Stage => !!s && typeof s.name === 'string' && typeof s.when === 'string' && Array.isArray(s.acts) && Array.isArray(s.signs) && [...s.acts, ...s.signs].every(x => typeof x === 'string');
const okStages = (v: unknown) => Array.isArray(v) && v.every(isStage);
export async function loadPath(kv: KV, academy: string, batch: string): Promise<TeachingPath> {
  try {
    const raw = await kv.getItem(pathKey(academy, batch)); if (!raw) return emptyPath(batch);
    const p = JSON.parse(raw);
    if (p?.batchId !== batch || !Array.isArray(p.versions)) return emptyPath(batch);
    if (p.draft !== null && !(typeof p.draft?.source === 'string' && okStages(p.draft.stages))) return emptyPath(batch);
    if (!p.versions.every((v: any) => Number.isInteger(v?.version) && typeof v.approvedAt === 'string' && okStages(v.stages) && validateStages(v.stages) === null)) return emptyPath(batch);
    return p as TeachingPath;
  } catch { return emptyPath(batch); }
}
export async function savePathLocal(kv: KV, academy: string, p: TeachingPath): Promise<void> { await kv.setItem(pathKey(academy, p.batchId), JSON.stringify(p)); }
