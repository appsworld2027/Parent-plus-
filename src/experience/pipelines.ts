// Pipeline A "First meaningful value" (MODULE-CONTRACTS.md section 3.4; ARCHITECTURE.md section 10; 3.01, 3.02).
// Stage 1 (batch saved) is the caller's and has already committed: nothing here can undo or fail it. Every later stage
// has its own try and fallback, so runFirstValue never throws. Pure apart from the injected page-draft stage, so the same
// input gives the same result (the page draft is one row per coach, so a retry reports "exists", never a duplicate).
import { composeFeed } from './compose';
import { buildContext, type ContextInput } from './context';
import type { EventBus } from './events';
import type { CoachContext, Feed } from './types';

export type PageDraftOutcome = 'created' | 'exists';
export type FirstValueStages = {
  // Module 21: make sure a private page draft exists (coach_pages, primary key user_id). Optional; injected by the caller.
  ensurePageDraft?: () => Promise<PageDraftOutcome>;
};
export type FirstValueInput = { batchId: string; context: ContextInput; bus?: EventBus; stages?: FirstValueStages };
export type FirstValueResult = {
  batchId: string;
  context: CoachContext | null;
  feed: Feed | null;                         // null only when the context itself failed: the caller shows the V4 Today
  celebratedAt: string | null;               // set when the one-time celebration is in this feed; the caller stores it once
  page: PageDraftOutcome | 'failed' | 'skipped';
  events: { delivered: number; failed: number };
  degraded: string[];                        // stage names that fell back (context's own plus pipeline stages)
};

export async function runFirstValue(input: FirstValueInput): Promise<FirstValueResult> {
  const degraded: string[] = [];
  let events = { delivered: 0, failed: 0 };
  // Stage 2: BatchCreated (ids only). The bus already isolates listeners; this guards the bus itself.
  if (input.bus) { try { events = input.bus.emit({ type: 'BatchCreated', batchId: input.batchId }); } catch { degraded.push('events'); } }

  // Stage 5 (page draft) is the only IO stage; it starts before the pure stages and is awaited once.
  let page: FirstValueResult['page'] = 'skipped';
  if (input.stages?.ensurePageDraft) {
    try { page = await input.stages.ensurePageDraft(); } catch { page = 'failed'; degraded.push('pageDraft'); }
  }
  const pageState = page === 'created' || page === 'exists' ? (input.context.page === 'none' ? 'draft' : input.context.page) : input.context.page;

  // Stages 3-6: context (theme, plan, Try This, glance, observations inside, each degrading alone), then compose.
  let context: CoachContext | null = null;
  try { context = buildContext({ ...input.context, page: pageState }); } catch { degraded.push('context'); }
  let feed: Feed | null = null;
  if (context) { try { feed = composeFeed(context); } catch { degraded.push('compose'); } }
  const celebratedAt = feed?.sections.some(c => c.type === 'celebration') ? input.context.now.toISOString() : null;
  return { batchId: input.batchId, context, feed, celebratedAt, page, events, degraded: [...(context?.degraded ?? []), ...degraded] };
}
