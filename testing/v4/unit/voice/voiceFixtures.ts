// Shared fixtures for the S-20..S-26 voice tests (P45 independent author). Fictional data only.
// The transcripts, rosters and expectations come from the prototype samples (testing/v4/eval/prototype-samples.json, VSAMP 1 to 5 of
// coach-plus-prototype-v4.html). The only product code used to BUILD a draft is the splitter, exactly as the voice-draft function does.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { splitByChild } from '../../../../supabase/functions/voice-draft/splitByChild';
import type { PendingDraft } from '../../../../src/voice/service';

type Child = { id: string; name: string };
type Sample = { id: string; title: string; scenario: string; roster: string; transcript: string };
const file = JSON.parse(readFileSync(join(__dirname, '..', '..', 'eval', 'prototype-samples.json'), 'utf8')) as { rosters: Record<string, Child[]>; samples: Sample[] };
export const rosters = file.rosters;
export const sample = (id: string): Sample => file.samples.find(s => s.id === id)!;
export const rosterOf = (id: string): Child[] => rosters[sample(id).roster];

/** The PendingDraft the review screen receives for a transcript: what voice-draft + save_voice_draft store (items, group note, unassigned text). */
export function draftFromText(transcript: string, rosterKey: string, map: (id: string) => string = x => x): PendingDraft {
  const r = splitByChild(transcript, rosters[rosterKey]);
  const items: PendingDraft['items'] = r.items.map((i, n) => ({ id: `item-${n + 1}`, studentId: map(i.studentId!), text: i.text, nameUnclear: false, scope: 'student' as const, flag: i.flag ?? null }));
  if (r.batch) items.push({ id: `item-batch`, studentId: null, text: r.batch, nameUnclear: false, scope: 'batch', flag: null });
  if (r.unassigned) items.push({ id: `item-loose`, studentId: null, text: r.unassigned, nameUnclear: true, scope: 'student', flag: r.unassignedFlag ?? null });
  return { draftId: 'draft-1', noteId: 'note-1', academyId: 'academy-1', batchId: 'batch-1', createdAt: '2026-12-05T04:30:00Z', items };
}
export const draftFromSample = (sampleId: string, map: (id: string) => string = x => x): PendingDraft => draftFromText(sample(sampleId).transcript, sample(sampleId).roster, map);

/** A ReviewClient that records every call and models the database's idempotency (observation id = request id = draft item id). */
export function fakeReview() {
  const calls: { name: string; args: any }[] = [];
  const observations = new Map<string, { note: string; recipients: string[]; audience: string }>();
  const handoffs = new Set<string>();
  const client = {
    pending: async () => [],
    rpc: async (name: string, args: any) => {
      calls.push({ name, args });
      if (name === 'save_observation') { observations.set(args.target_observation, { note: args.note_text, recipients: args.recipient_ids, audience: args.audience_kind }); return { data: { id: args.target_observation, revision: 1, status: 'recorded' }, error: null }; }
      if (name === 'queue_parent_feedback') { for (const s of args.selected_students) handoffs.add(`${args.target_request}:${s}`); return { data: args.selected_students.map((s: string) => `h-${args.target_request}-${s}`), error: null }; }
      return { data: null, error: null };
    },
  };
  return { client, calls, observations, handoffs, names: () => calls.map(c => c.name), of: (n: string) => calls.filter(c => c.name === n) };
}
