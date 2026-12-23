import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, dump, signIn, watch } from './real';
test('sign in', async ({ page }) => { const log = watch(page); await signIn(page, readFileSync('/tmp/claude-0/s/088294314898/scratchpad/rule/a.txt', 'utf8')); await dump(page, 'rule-si', 2500); await dump(page, 'rule-si2', 6000); console.log(log.join('\n')); });
