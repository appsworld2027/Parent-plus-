// P303-B: the 12 stages from rows alone, drawing and football; one coach each, only rows change between the pictures.
import { test } from '@playwright/test';
import { walk } from './b-stages';
test('drawing', async ({ browser }) => { await walk(browser, 'b-dr', 'Meera Pillai', 'drawing', 'Beginners', ['Aarav Test', 'Diya Test'], 'F'); });
test('football', async ({ browser }) => { await walk(browser, 'b-fo', 'Arjun Das', 'football', 'Under 10', ['Kabir Test', 'Tara Test'], 'M'); });
