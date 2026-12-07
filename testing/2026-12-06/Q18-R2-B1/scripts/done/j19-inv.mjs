export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await page.getByText('Kiara Test').first().click(); await page.waitForTimeout(4000);
  R.inv = await L.text(page); R.c = await L.controls(page); await L.shot(page, 'fee-reminders-X-001--overdue-invoice', true);
  return R;
};
