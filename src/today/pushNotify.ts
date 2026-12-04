import { supabase } from '../auth/client';

// Best-effort browser push after the in-app notice is saved (the in-app notice is the source of truth; WPN-08).
export async function notifyFamilies(batchId: string, _message?: string): Promise<void> {
  // Content-free push: the coach's text is never sent to the push service.
  try { await supabase?.functions.invoke('notify-batch', { body: { batch_id: batchId } }); } catch { /* In-app notice already saved. */ }
}
