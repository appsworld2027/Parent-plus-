import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import { buttons, phone, steps } from './rtb';
const v = JSON.parse(readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rtj/join.json', 'utf8'));
test('invited coach, next class tomorrow', async ({ browser }) => { sql(`update class_sessions set starts_at=starts_at-interval '4 hours',ends_at=ends_at-interval '4 hours' where batch_id='${v.b}'`); const p = await phone(browser), s = steps(p, '../rtj/doors', 700); await signIn(p, v.n); await s('today', undefined, 4000); console.log(await buttons(p)); console.log('course/profile doors', await b(p, /Pick a course|View Your Profile|Use this course/).count()); });
