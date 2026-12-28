// Reads and changes the coach's own recordings (my_captures, change_capture, delete_capture). Words only: a sound is on the phone it was recorded with (src/v6/record/check/sounds.ts).
import { supabase } from '../../../auth/client';
import type { CaptureOut } from '../../../contracts/classReview';
import { pages } from '../../memory/service';
import { PAGE } from '../../memory/rules';

const rpc = async (name: string, args: Record<string, unknown>) => { if (!supabase) throw new Error('Client unavailable'); const r = await supabase.rpc(name, args); if (r.error) throw r.error; return r.data as unknown; };
/** A server without the tables of V6.6 has no recordings. */
const NOT_THERE = ['42P01', '42883', 'PGRST202', 'PGRST205'];
export const loadRecordings = (academy: string): Promise<CaptureOut[]> => pages(async before => ((await rpc('my_captures', { p_academy: academy, p_before: before, p_limit: PAGE })) ?? []) as CaptureOut[], r => r.created_at).then(all => [...new Map(all.map(r => [r.id, r])).values()], e => { if (NOT_THERE.includes(String((e as { code?: unknown }).code))) return []; throw e; });
export const soundRemoved = (id: string) => rpc('change_capture', { p_capture: id, p_title: null, p_words: null, p_has_sound: false, p_expected_revision: null });
export const deleteRecording = (id: string) => rpc('delete_capture', { p_capture: id });
