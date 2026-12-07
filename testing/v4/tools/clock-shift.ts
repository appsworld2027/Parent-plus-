// Moves the JS clock forward by SHIFT_DAYS. PGlite's WASM now() reads Date.now, so database tests see the shifted day too.
// Used by `npm run check:v4-clock` to find tests that only pass on the day they were written (hard-coded dates + now()/current_date).
const days = Number(process.env.SHIFT_DAYS || 0);
const RealDate = Date; const offset = days * 86400000;
class ShiftDate extends RealDate {
  constructor(...a: any[]) { if (a.length === 0) super(RealDate.now() + offset); else super(...(a as [any])); }
  static now() { return RealDate.now() + offset; }
}
(globalThis as any).Date = ShiftDate;
