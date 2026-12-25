// One tick a second, on the second, only while the app can be seen. Time left is always worked out from the clock,
// so midnight, a time-zone change or a sleeping phone cannot make it drift.
export type Visibility = { visible: () => boolean; watch: (changed: (visible: boolean) => void) => () => void };

export function startTicker(tick: (now: number) => void, page: Visibility): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => { tick(Date.now()); timer = setTimeout(run, 1000 - (Date.now() % 1000)); };
  const halt = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
  const unwatch = page.watch(visible => { halt(); if (visible) run(); });
  if (page.visible()) run();
  return () => { halt(); unwatch(); };
}
