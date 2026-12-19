export default async ({ L, accounts }) => { const page = accounts.coach.page; await L.shot(page, 'Q40-peek'); return { t: await L.text(page), c: await L.controls(page) }; };
