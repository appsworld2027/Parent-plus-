// Which open page has the unfinished recording. The browser's own locks say so: they are shared by all tabs of the app, write nothing down, and go by themselves when a page is closed or lost, so that its recording is offered again at once.
export type Tabs = {
  /** Another open page has it. */ elsewhere(name: string): Promise<boolean>;
  /** This page has it from now on, until the answer is called. Null: another page has it. */ take(name: string): Promise<(() => unknown) | null>;
};
/** A browser without locks (Safari before 15.4): every page is taken for the only one. */
export const alone: Tabs = { elsewhere: async () => false, take: async () => () => undefined };
const locks = () => (typeof navigator === 'undefined' ? undefined : navigator.locks);
export const openTabs: Tabs = {
  async elsewhere(name) { const l = locks(); if (!l) return false; try { return !!(await l.query()).held?.some(x => x.name === name); } catch { return false; } },
  take(name) {
    const l = locks(); if (!l) return alone.take(name);
    return new Promise(done => {
      const kept: Promise<unknown> = l.request(name, { ifAvailable: true }, lock => { if (!lock) { done(null); return undefined; } return new Promise<void>(free => done(() => { free(); return kept; })); }).catch(() => done(() => undefined));
    });
  },
};
