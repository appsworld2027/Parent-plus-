// The one line above a quality report: the first thing that is wrong, in words (VL-A-11).
import { expect, it } from 'vitest';
import type { Quality } from '../../supabase/functions/_shared/voice-lab/contract';
import { all, NOT_SAID } from '../../admin/voice-lab/record/kind';
import { qualityOf } from '../../admin/voice-lab/record/quality';
import { verdict } from '../../admin/voice-lab/record/report';
import { join_, mixed, noise, silence, speechLike } from '../../testing/voice-lab/support/sound';

const of = (s: Int16Array, missing = 0): Quality => qualityOf(s, { missing, asked: all(false), on: NOT_SAID });
it.each([
  ['talk', of(speechLike(6)), '✓ Good sound'], ['half a second', of(speechLike(0.5)), '! Very short'], ['half of it silent', of(join_(speechLike(4), silence(4))), '! Too quiet: hold the phone nearer'],
  ['shouting into it', of(speechLike(6, 3)), '! Too loud: hold the phone further away'], ['talk in a loud hall', of(mixed(speechLike(6), noise(6, 0.2))), '! Noisy around you'], ['three seconds lost', of(speechLike(6), 3), '! Some seconds are missing'],
])('%s', (_, q, says) => { expect(verdict(q)).toBe(says); });
