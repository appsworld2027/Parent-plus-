// Content & Knowledge (module 31, W3.3): FAQ types. Closed unions; no React, no Supabase.
export const FAQ_INTENTS = ['time', 'fees', 'learn', 'age', 'seats', 'join', 'where', 'bring', 'duration', 'contact', 'experience', 'qualification', 'safety', 'mode', 'change', 'size'] as const;
export type Intent = typeof FAQ_INTENTS[number];

// Intents whose answer the coach may write in their own words (10.08). Everything else is a fixed template.
export const EDITABLE_INTENTS = ['fees', 'seats', 'bring'] as const;
export type EditableIntent = typeof EDITABLE_INTENTS[number];

// Published facts only (MODULE-CONTRACTS 5.2): build this from the published snapshot, never from the coach's draft or live profile.
export type FaqFacts = {
  published: boolean;
  coachName: string;
  subjects: string[];
  learn?: string;                 // what learners explore (published pack summary)
  themes?: string[];              // approved roadmap themes
  ageGroup?: string;
  area?: string;                  // area or city only (validated on publish)
  mode?: string;                  // teaching mode, e.g. "In person, small groups"
  feeNote?: string;
  seats?: string;
  experience?: string;
  qualifications?: string;
  durationMinutes?: number | null;
  days?: string[];                // published batch days, display labels
  times?: string[];               // published batch start times, display labels
  bring?: string;                 // default "what to bring" from the pack
  physical?: boolean;             // physical subject (safety wording)
  safetyPassed?: boolean;         // the age-and-equipment safety gate has passed
  answers?: Partial<Record<EditableIntent, string>>;  // the coach's PUBLISHED custom answers
};

export type FaqRoute = 'expressInterest' | 'askCoach';
export type FaqAnswer = { text: string; route?: FaqRoute; missing: boolean };
export type FaqChip = { intent: Intent; label: string };

// Row returned to guests by get_shared_coach_page(token) (W3.0 snapshot); null when the page is not published.
export type SharedPageRow = { coach_name: string; activity: string; about: string; age_group: string; area: string; price_note: string } | null;
