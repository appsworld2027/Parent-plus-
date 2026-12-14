// Fictional published-page snapshots for the Creative & Asset Engine tests (lane L9). No real people or data.
import type { AssetSnapshot } from '../../src/creative';

export const publishedSnap = (over: Partial<AssetSnapshot> = {}): AssetSnapshot => ({
  status: 'published',
  version: 3,
  url: 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e',
  coachName: 'Ananya Rao',
  activity: 'Drawing',
  area: 'Indiranagar, Bengaluru',
  ageGroup: 'Ages 6–10',
  about: 'Small friendly batches where children learn to observe, sketch and colour with confidence.',
  timings: ['Mon, Wed, Fri · 4:00 PM', 'Mon, Wed, Fri · 5:00 PM'],
  groupName: 'Little Strokes',
  ...over,
});

// The render context every caller must pass: the roster's learner names (may be empty) and the app's own page origin.
export const ORIGIN = 'https://coachplus.in';
export const CTX = { learnerTokens: [] as string[], pageOrigin: ORIGIN };
