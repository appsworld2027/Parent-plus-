// The two sheets that open over any screen (V6.6): Record anything (src/v6/record, lane D) and Class review (src/v6/review, lane E). Any screen opens them with `useShell().record({...})` and `useShell().review({...})`;
// only one is open at a time, and opening one closes the other. What a sheet is given lives in memory only. Pure.
import type React from 'react';

/** A class date. */
export type ClassRef = { sessionId: string; batchId: string };
export type RecordWay = 'audio' | 'video' | 'photo' | 'file' | 'text';
/** Everything is optional: left out, the sheet fills in the class running now, else the class just finished, else the last one without a review (10-V6.6-CHANGES 4.1). */
export type RecordAsk = {
  /** Opens this way at once: "Moment" the camera ('photo'), "Quick note" writing ('text'). Left out: how the coach likes to start, or the choice. */ way?: RecordWay;
  /** null: no class, and none is looked for. */ class?: ClassRef | null;
  /** `key` as in src/contracts/classReview.ts (`activity_key`); `name` the title as it is today. */ activity?: { key: string; name: string };
  /** The children it is about, filled in. */ studentIds?: string[];
  /** "What is it for", filled in. */ purpose?: 'class' | 'student' | 'me' | 'keep';
  /** Opened from the class review: called with the id of what was kept, or null, when the sheet is done; the caller opens the review again. Without it the sheet just closes. */ back?: (captureId: string | null) => void;
};
/** A recording on its way from Record anything to the class review ("Prepare my review"). `id`: its id on this phone, for the kept sound. */
export type HandedSound = { id: string; sound: Blob; seconds: number; fromFile: boolean };
export type ReviewAsk = {
  /** Left out: the class running now, just finished, or the last one without a review. */ class?: ClassRef;
  /** 'prepare': the words or sounds given here go straight to "Prepare my review". 'add': Add more to this review. 'resume': go on with the unfinished review of this phone ("Continue"), without asking again. */ start?: 'talk' | 'write' | 'taps' | 'prepare' | 'add' | 'resume';
  words?: string; sounds?: HandedSound[]; /** The unfinished recording these came from. It waits on the phone until the review has them: `unfinished.drop({ owner, academy }, from)` of record/capture/unfinished.ts. */ from?: string;
};
export type SheetAsk = { sheet: 'record'; ask: RecordAsk } | { sheet: 'review'; ask: ReviewAsk };
/** What a sheet is drawn with. `onClose` takes it away; it asks nothing, the sheet itself asks before work is lost. */
export type SheetProps<Ask> = { ask: Ask; onClose: () => void };
export type RecordSheetProps = SheetProps<RecordAsk>;
export type ReviewSheetProps = SheetProps<ReviewAsk>;
export type SheetPart<Props> = React.ComponentType<Props>;
