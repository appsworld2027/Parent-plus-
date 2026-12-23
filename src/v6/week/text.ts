// The week's days and times in the library's words.
import type { Library } from '../../library';
import { timeLabel, type ClassRow } from './week';

export const dayText = (lib: Library, day: string) => lib.text(`classes.${day.toLowerCase()}` as never);
/** What was understood, the place included, so the coach can check it. */
export const heardText = (lib: Library, r: ClassRow) => `${rowText(lib, r)}${r.place ? ` · ${r.place}` : ''}`;
export const rowText = (lib: Library, r: ClassRow) => `${r.days.map(d => dayText(lib, d)).join(' · ')} · ${timeLabel(r.start)}`;
