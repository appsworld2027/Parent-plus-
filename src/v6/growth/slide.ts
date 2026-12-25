/** The nearest step inside the limits. */
export const snap = (n: number, min: number, max: number, step: number) => Math.min(max, Math.max(min, min + Math.round((n - min) / step) * step));
/** V6-R-29: only the coach's own batches and the two numbers on the sliders. No batch yet: one, so the sum is exactly what the coach set. */
export const whatIf = (batches: number, students: number, fee: number) => { const potential = Math.max(1, batches) * students; return { potential, revenue: potential * fee }; };
