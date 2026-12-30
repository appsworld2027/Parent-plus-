// Every recorder of the lab. A new one is one new file and one line here.
import { focus } from './focus.ts';
import type { LabRecorder } from './kind.ts';
import { raw } from './raw.ts';
import { standard } from './standard.ts';
export const recorders: LabRecorder[] = [standard, focus, raw];
