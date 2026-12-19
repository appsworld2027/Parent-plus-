export default async ({ L, accounts, signup }) => {
  const R = {};
  R.signup = await signup('parent', 'qa-q35-r2c-parent@example.test', true);
  const page = accounts.parent.page;
  R.after = (await L.text(page)).slice(0, 600); R.c = await L.controls(page);
  await L.shot(page, 'coach-w1-families-SC-013--parent-signup');
  return R;
};
