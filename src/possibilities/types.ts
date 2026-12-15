// Growth Engine (module 25) contracts: free windows, opportunities "to consider" and the illustrative simulator.
// Pure data shapes; no IO (MODULE-CONTRACTS.md section 2, module 25).
import type { AgeBand } from '../curriculum';

export type FreeWindow = { day: string; from: string; to: string; minutes: number; weekend: boolean };

export type OpportunityKind = 'weekend' | 'one_to_one' | 'short' | 'trial' | 'seasonal' | 'advanced' | 'online' | 'complementary';
// What "Turn into a batch" pre-fills (6.10). Nothing is saved by the engine.
export type BatchDraftSeed = { name: string; programmeWeeks: number | null; minutes: number };
export type Opportunity = {
  id: string; kind: OpportunityKind; title: string; note: string;
  evidence: string;          // why this is shown, from the coach's own data (PRD P3, P4)
  label: 'to consider';      // never "demand"
  draft: BatchDraftSeed | null;
};
export type OpportunityOptions = { month?: number; ageBand?: AgeBand; equipment?: string[] };

export type TrialStage = { kind: 'warmup' | 'main' | 'explore' | 'close' | 'observe'; title: string; minutes: number; steps: string[] };
export type TrialConcept = { available: false; reason: string } | {
  available: true; templateId: string; title: string; objective: string; minutes: number; stages: TrialStage[];
  specific: boolean;              // false when a physical pack lacks age band or equipment (P12, D-V4P-06)
  safetyNote: string | null;      // "Supervise closely" on every physical pack
};
export type BatchDraft = { name: string; minutes: number; programmeWeeks: number | null; saved: false };

export type SimInput = { batches: number; studentsPerBatch: number; feePerMonth: number; weeklyMinutesPerBatch?: number };
export type SimKey = 'batches' | 'studentsPerBatch' | 'feePerMonth' | 'weeklyMinutesPerBatch';
export type SimResult = {
  batches: number; studentsPerBatch: number; feePerMonth: number; adjusted: SimKey[];
  enrolments: number; monthly: number; annual: number;
  monthlyHours: number; perHour: number | null; plusOneBatch: number | null;
  label: 'illustrative'; footer: string;
};
export type FeeRow = { fee: number; monthly: number; annual: number; adjusted: boolean };
export type FeeComparison = { rows: FeeRow[]; ignored: number };
export type Source = 'your data' | 'assumption';
export type CurrentSetup = {
  assumptions: Required<SimInput>;
  source: Record<keyof SimInput, Source>;
  note: string;
};
