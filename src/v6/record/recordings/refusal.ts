// Why a recording was not saved, for its own page and for the line at the top of every screen. A small file: that line comes with the first download.
import type { AppTextKey } from '../../../library';

export const refusal = (hint: string): AppTextKey => (hint === 'agreement' ? 'rec1.refused-agreement' : hint === 'child' ? 'rec1.refused-child' : 'rec1.refused-other');
