// W7 lane PERA, fixture build: timetable by photo and by pasted text (Existing timetable), and the week the parser makes of common Indian styles.
import { test } from '@playwright/test';
import { atStepThree, button, SUBJECTS } from '../week-support';
import { dump } from './real';
import { parseWeek, classRows } from '../../../src/v6/week/week';
test('parser', () => {
  for (const s of ['Mon/Wed/Fri 4-5pm Beginners\nTue/Thu 5-6pm Intermediate\nSat 10am-11:30am Advanced', 'Monday & Wednesday 4:00 PM Beginners', 'M W F 4pm Beginners', 'MWF 4pm Beginners', 'Beginners: Mon, Wed, Fri – 4:00 to 5:00 PM', 'Beginners\nMon Wed Fri 4pm\nAdvanced\nTue Thu 5pm', 'Mon 4pm, 5pm and 6pm Beginners', 'Mon 4 pm Beginners, 5 pm Intermediate, 6 pm Advanced', 'Weekends 10am Skating', 'Daily 6am Yoga', 'Weekdays 4pm Tuition', 'Mon Wed Fri 4 to 5 Beginners', 'Sat Sun 10 to 11 am Gym', 'Every Saturday at 9 in the morning Gym', 'Mon-Fri 16:00-17:00 Beginners'])
    console.log('PARSE', JSON.stringify(s), '=>', classRows(parseWeek(s)).map(r => `${r.name}[${r.days.join(' ')} ${r.start}-${r.end}]`).join(' ; ') || 'NOTHING');
});
test('photo', async ({ page }) => {
  await atStepThree(page, SUBJECTS[0], { photoLines: ['Class timetable', 'Mon Wed Fri 4:00 PM Beginners', 'Tue Thu 5:00 - 6:30 PM Advanced', 'Saturday 10 AM Sketch club', 'Fees due on 5th'] }); await button(page, '📷 Photo').click(); await dump(page, 'fix-photo');
  const pick = page.waitForEvent('filechooser'); await button(page, 'Choose a photo').click();
  await (await pick).setFiles({ name: 'timetable.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
  await page.getByTestId('v6-b_review').waitFor({ timeout: 10000 }); await dump(page, 'fix-photo-week');
});
