// What the invited coach was given, for "Building your space": the invite is forgotten by then, so the counts are kept on the device.
const KEY = 'parentplus.invited-classes';
export type Given = { classes: number; sessions: number };
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const store = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export function rememberInvitedClasses(g: Given, to: Store | null = store()): void { try { to?.setItem(KEY, `${g.classes},${g.sessions}`); } catch { /* the screen then says only the week */ } }
export function invitedClasses(from: Store | null = store()): Given {
  let parts: number[] = [];
  try { parts = (from?.getItem(KEY) ?? '').split(',').map(Number); } catch { /* nothing kept */ }
  const [classes, sessions] = parts;
  return Number.isInteger(classes) && Number.isInteger(sessions) ? { classes, sessions } : { classes: 0, sessions: 0 };
}
