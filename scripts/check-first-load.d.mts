export const WAYS: Record<'coach' | 'parent' | 'visitor', { file: string; limit: number }>;
export function firstLoad(dir: string): Record<'coach' | 'parent' | 'visitor', { kb: number; limit: number; files: number }>;
