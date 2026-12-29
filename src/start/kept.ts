// Is a sign-in kept in this browser? It decides nothing but which files are fetched at once: who may enter is asked in src/auth, as always.
type Area = { readonly length: number; key(i: number): string | null };
const AREAS: (() => Area)[] = [() => globalThis.sessionStorage, () => globalThis.localStorage];
export const signInKept = (areas = AREAS): boolean => areas.some(area => { try { const a = area(); return Array.from({ length: a.length }, (_, i) => a.key(i)).some(k => /^sb-.+-auth-token$/.test(k ?? '')); } catch { return false; } });
