// Apart from draft.ts: the phone's store of unfinished reviews needs only this at every opening, not the rules that sort a review.
/** Which unfinished review it is, for the phone's own store. */
export const rootOf = (d: { id: string; root?: string }): string => d.root ?? d.id;
