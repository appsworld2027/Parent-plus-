// The week's days and times in the library's words.
import type { Library } from '../../library';
import { timeLabel, type ClassRow } from './week';

export const dayText = (lib: Library, day: string) => lib.text(`classes.${day.toLowerCase()}` as never);
export const rowText = (lib: Library, r: ClassRow) => `${r.days.map(d => dayText(lib, d)).join(' · ')} · ${timeLabel(r.start)}`;
