// V4+ journeys page-editor journeys (task 197-PE group; page editor, 8.06 / 8.08 / 16.06; also the programmes empty state). Flag on, stubbed network, fictional data.
//  PE-ED1 an approved roadmap exists -> "Add from my roadmap" offers the class; tapping it adds a programme with the roadmap themes.
//  PE-ED2 photo picker: a generated fictional PROGRESSIVE JPEG goes through the on-device re-encode and is accepted (setInputFiles);
//       failure case: a text file is refused with the plain message.
//  PE-ED3 programmes empty state: no approved roadmap -> no roadmap button, no programme fields, "Add a programme" only.
// (The founder script's own PE1..PE3 rows are the guest/plan/parent-card journeys; these specs cover the page-editor surfaces named in the task.)
import { expect, test, type Page } from '@playwright/test';
import { seedCoach, signIn, type Coach } from './fixtures/coaches';
import { EMPTY_PAGE, seedApprovedRoadmap, stubCoachPage } from './fixtures/pageStub';

test.describe.configure({ timeout: 90_000 });
const BATCH = '00000000-0000-0000-0000-000000000312';
const ANANYA: Coach = { key: 'ananya', displayName: 'Ananya Rao', batches: [{ id: BATCH, name: 'Little Strokes', slots: [1, 3, 5].map(weekday => ({ weekday, start: '17:00' })) }] };
const OWN = { activity: 'Drawing (sketching)', about: 'Weekend drawing classes for young children, taught my way.', age_group: '4 to 7', area: '', price_note: '' };
// Generated with PIL (progressive=True): a 24x16 fictional gradient. Baseline-only decoders refuse it; the app re-encodes it on the device.
const PROGRESSIVE_JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wgARCAAQABgDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABAAF/8QAFwEAAwEAAAAAAAAAAAAAAAAAAAEDBf/aAAwDAQACEAMQAAABfhq1dWZY0L//xAAZEAEAAwEBAAAAAAAAAAAAAAADAQIEABH/2gAIAQEAAQUCtlJeiWCR0ewWjqJRqLgsXf/EABsRAAIBBQAAAAAAAAAAAAAAAAEDAAQRFCEi/9oACAEDAQE/AS1iLLZsTFpn9Ez/xAAbEQABBAMAAAAAAAAAAAAAAAACAAEDIRETof/aAAgBAgEBPwHJx0Vt1awOwdf/xAAhEAABAwMEAwAAAAAAAAAAAAABAAIDERIhBBNRYTFBkf/aAAgBAQAGPwJzoCyF3WB8QE7LDwvGTysVAytucXs7V2mJkaM090X/xAAgEAACAAUFAQAAAAAAAAAAAAABEQAhQVGRMWFxgaGx/9oACAEBAAE/IRc2LEwFhzvgp0hYu7HOT1ABKsFm/sLVINUhXsyWh/XxfJurBQkPZ18j/9oADAMBAAIAAwAAABDA/wD/xAAcEQACAgIDAAAAAAAAAAAAAAARMQEhAEFRYZH/2gAIAQMBAT8QloAyOiJdyL3VMDENwwmh7Z1Iz//EAB4RAAEDBAMAAAAAAAAAAAAAAAEAETEhYXGBkbHB/9oACAECAQE/EKkPQwfDplHjXngwv//EABoQAQEAAwEBAAAAAAAAAAAAAAERACExQcH/2gAIAQEAAT8QFwEWcQIpLwHqjQxIhBqhpygxEB0jpMB9UUhAybG4Ad8K76aL2mB7FTyfCmrly0hmACLLB5Ydp24aMiou1R9YYCGg9P/Z';

async function openEditor(page: Page, opts: { roadmap: boolean }) {
  await seedCoach(page, ANANYA);
  if (opts.roadmap) await seedApprovedRoadmap(page, BATCH, [{ name: 'Lines and shapes', when: 'Month 1', acts: ['Draw lines'], signs: ['Holds the pencil well'] }, { name: 'Shading', when: 'Month 2', acts: ['Soft shading'], signs: ['Blends tones'] }]);
  await stubCoachPage(page, { ...EMPTY_PAGE, values: OWN });
  await signIn(page);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByText('My Class Page', { exact: true }).click();
  await expect(page.getByTestId('page-editor-host')).toBeVisible({ timeout: 20_000 });
}

test('PE-ED1 approved roadmap: "Add from my roadmap" offers the class and adds its themes as a programme (8.06)', async ({ page }, info) => {
  await openEditor(page, { roadmap: true });
  await expect(page.getByRole('button', { name: 'Add programme from my roadmap: Little Strokes', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Programme 1 name', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add programme from my roadmap: Little Strokes', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Programme 1 name', exact: true })).toHaveValue('Little Strokes');
  const outcomes = await page.getByRole('textbox', { name: 'Programme 1 outcomes', exact: true }).inputValue();
  expect(outcomes).toContain('Lines and shapes'); expect(outcomes).toContain('Shading');
  await expect(page.getByRole('button', { name: 'Add programme from my roadmap: Little Strokes', exact: true })).toHaveCount(0); // already added
  await info.attach('PE-ED1--roadmap-programme', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('PE-ED2 photo picker: a generated progressive JPEG is re-encoded on the device and accepted (16.06, 8.08)', async ({ page }, info) => {
  await openEditor(page, { roadmap: false });
  expect(Buffer.from(PROGRESSIVE_JPEG, 'base64').includes(Buffer.from([0xff, 0xc2])), 'the fixture really is a progressive JPEG (SOF2 marker)').toBe(true);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose photo', exact: true }).click();
  await (await chooser).setFiles({ name: 'fictional-progressive.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(PROGRESSIVE_JPEG, 'base64') });
  await expect(page.getByText(/^Photo ready \(\d+ × \d+\)\. Location and camera details were removed\.$/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('img', { name: 'Preview of your chosen photo' })).toBeVisible();
  await expect(page.getByText('This JPEG is saved in a format we cannot check yet.', { exact: false })).toHaveCount(0);
  await info.attach('PE-ED2--photo-ready', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('PE-ED2 failure case: a file that is not a real photo is refused with the plain message', async ({ page }, info) => {
  await openEditor(page, { roadmap: false });
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose photo', exact: true }).click();
  await (await chooser).setFiles({ name: 'not-a-photo.png', mimeType: 'image/png', buffer: Buffer.from('fictional text, not a photo') });
  await expect(page.getByText('Choose a JPEG, PNG or WebP photo.', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/^Photo ready/)).toHaveCount(0);
  await info.attach('PE-ED2--not-a-photo', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});

test('PE-ED3 programmes empty state: no approved roadmap offers no roadmap button, only "Add a programme"', async ({ page }, info) => {
  await openEditor(page, { roadmap: false });
  await expect(page.getByRole('heading', { name: 'Programmes', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add a programme', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Add programme from my roadmap/ })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Programme 1 name', exact: true })).toHaveCount(0);
  await info.attach('PE-ED3--programmes-empty', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});
