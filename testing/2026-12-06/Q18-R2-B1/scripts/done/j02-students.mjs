export default async ({ L, accounts }) => {
  const page = accounts.coach.page; const R = {};
  await L.tab(page, 'Students'); R.list = await L.text(page); R.c = await L.controls(page);
  await L.shot(page, 'Q40-students-list');
  return R;
};
