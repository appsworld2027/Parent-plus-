// Lane RTH, neighbour of QA-DEF-13505 on the safety card: typed and not saved, then Back; and with V6 off, Back to students.
import { test } from '@playwright/test';
import { b, box, db, openCard, phone, say, shot } from './rth-kit';
import { back } from './rtd-kit';
test('v6', async ({ browser }) => { const p = await phone(browser); await openCard(p, 'v6', 'Mira'); await box(p, 0).fill('Typed 90000 00077'); await back(p, 800); const q = await p.getByText('Leave without saving?').count(); await shot(p, 'cardback-v6'); say('CARD v6 Back asks', q, 'card still open', await box(p, 0).count(), db('Mira')); if (await box(p, 0).count() === 0) { await b(p, /Families connected/).click(); await p.waitForTimeout(1500); say('opened again', await box(p, 0).inputValue()); } });
test('old', async ({ browser }) => { const p = await phone(browser); await openCard(p, 'old', 'Kabir'); await box(p, 0).fill('Typed 90000 00077'); await b(p, 'Back to students').click(); await p.waitForTimeout(900); await shot(p, 'cardback-old'); say('CARD old Back asks', await p.getByText(/without saving|unsaved|Leave|discard/i).count(), 'card still open', await box(p, 0).count(), db('Kabir')); });
