// S-13 / S-14 / S-41 two-device browser run (gate G3): a coach phone and a parent phone in separate browser contexts share
// one families backend (testing/v4/e2e/families-two-device.ts). Oracle: testing/v4/scenarios/S-13, S-14, S-41 and prototype
// v4 views families, invite, pview. Fictional data only; fixture backend; no request leaves the machine.
import { expect, test } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { claim, coachDevice, contexts, familiesStore, invite, KABIR, openFamilies, OTHER_PARENT, PARENT, parentDevice, RIA, sendUpdate, signInParent, type FamiliesStore } from './families-two-device';

const HELD_NOTE = 'Fictional Ria shaped a small clay bowl and smoothed the rim.';
const OTHER_CHILD_NOTE = 'Fictional Kabir painted a kite with three colours.';
const LATER_NOTE = 'Fictional Ria glazed her bowl and named the colours.';
const PUSH = 'https://push.example.test/send/fictional-parent-phone';

const delivered = (store: FamiliesStore, student: string) => store.handoffs.filter(h => h.student_id === student).map(h => h.state);

test('S-13 T16 / S-14 T23 / S-41 T15 two devices: invite, wrong child rejected, approve, held update and push on connect, own child only, disconnect ends access at once', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const store = familiesStore();
  const [coachCtx, parentCtx, otherCtx] = await contexts(browser, info, 3);
  const coach = await coachDevice(coachCtx, store);
  await login(coach); await expect(coach.getByRole('tab', { name: 'Today', exact: true })).toBeVisible();

  // Before any family is connected, the coach approves one update per child: both are held (S-14).
  await sendUpdate(coach, 'Fictional Ria', HELD_NOTE); await expect.poll(() => delivered(store, RIA)).toEqual(['awaiting_parent_link']);
  await sendUpdate(coach, 'Fictional Kabir', OTHER_CHILD_NOTE); await expect.poll(() => delivered(store, KABIR)).toEqual(['awaiting_parent_link']);
  await openFamilies(coach);
  await expect(coach.getByText('Updates are only visible inside Parent Plus.', { exact: true })).toBeVisible();
  await expect(coach.getByText('0 of 2 families connected', { exact: true })).toBeVisible();
  await expect(coach.getByLabel('Fictional Clay Class: 0 of 2 connected', { exact: true })).toBeVisible(); // v4 per-batch row
  await expect(coach.getByText('2 updates held for 2 families.', { exact: true })).toBeVisible();
  await coach.getByRole('button', { name: "Invite Fictional Ria's family", exact: true }).click();
  await expect(coach.getByRole('button', { name: '‹ All families', exact: true })).toBeVisible();
  await expect(coach.getByRole('heading', { name: 'Fictional Ria', exact: true })).toBeVisible();
  await expect(coach.getByText(/^1 update is held until this family connects \(up to 30 days; the oldest expires in (29|30) days\)\.$/)).toBeVisible();
  await expect(coach.getByText('This family is not connected, so they see nothing. 1 update is held.', { exact: true })).toBeVisible();
  const first = await invite(coach);

  // Parent phone: alerts on, then a wrong-child claim (Dev instead of Ria).
  const parent = await parentDevice(parentCtx, store, PARENT, PUSH);
  await signInParent(parent, PARENT.email);
  await parent.getByRole('button', { name: 'Turn on notifications', exact: true }).click();
  await expect(parent.getByText('Alerts are on for this device', { exact: true })).toBeVisible();
  expect(store.subs.get(PARENT.id)).toEqual([PUSH]);
  await expect(parent.getByText(HELD_NOTE, { exact: true })).toHaveCount(0);
  await claim(parent, first, 'Dev');
  await expect(parent.getByText('Coach student: Fictional Ria → Your child: Dev', { exact: true })).toBeVisible();
  await parent.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).check();
  await parent.getByRole('button', { name: 'Request coach approval', exact: true }).click();

  // A second verified parent who got the forwarded code is refused and creates nothing (S-13 N6).
  const other = await parentDevice(otherCtx, store, OTHER_PARENT, 'https://push.example.test/send/fictional-other-phone');
  await signInParent(other, OTHER_PARENT.email);
  await other.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await other.getByRole('button', { name: 'Connect a coach', exact: true }).click();
  await other.getByLabel('Coach invitation code', { exact: true }).fill(first);
  await other.getByRole('combobox', { name: 'Child receiving this feedback', exact: true }).selectOption({ label: 'Ria' });
  await other.getByRole('button', { name: 'Review coach invitation', exact: true }).click();
  await expect(other.getByRole('alert').filter({ hasText: 'unavailable for this account' }).last()).toBeVisible();
  expect(store.requests.map(r => ({ child: r.child_name, by: r.parent_user_id, status: r.status }))).toEqual([{ child: 'Dev', by: PARENT.id, status: 'pending' }]);

  // Coach sees the claim names Dev, not Ria: wrong child, reject. Nothing becomes visible.
  await coach.getByRole('button', { name: 'Refresh Parent requests', exact: true }).click();
  await expect(coach.getByText('Parent’s child: Dev · birth date: not provided', { exact: true })).toBeVisible();
  await expect(coach.getByRole('heading', { name: 'Claim waiting for you', exact: true })).toBeVisible();
  await expect(coach.getByRole('button', { name: 'Reject Parent connection for Fictional Ria', exact: true })).toHaveText('Wrong child: reject');
  await expect(coach.getByRole('button', { name: 'Approve Parent connection for Fictional Ria', exact: true })).toHaveText('Approve');
  await coach.getByRole('button', { name: 'Reject Parent connection for Fictional Ria', exact: true }).click();
  await expect(coach.getByText('Rejected. Nothing became visible.', { exact: true })).toBeVisible();
  expect(store.links).toEqual([]); expect(store.pushes).toEqual([]); expect(delivered(store, RIA)).toEqual(['awaiting_parent_link']);
  await parent.reload(); await expect(parent.getByRole('tab', { name: 'Choose child Ria', exact: true })).toBeVisible();
  await expect(parent.getByText(HELD_NOTE, { exact: true })).toHaveCount(0);
  // The used code cannot be claimed again for another child (single use).
  await claim(parent, first, 'Ria');
  await expect(parent.getByRole('alert').filter({ hasText: 'unavailable for this account' }).last()).toBeVisible();

  // Fresh invitation, correct child, coach approves: the held update is delivered and one content-free push goes out.
  const second = await invite(coach, first); expect(second).not.toBe(first);
  await parent.reload(); await expect(parent.getByRole('tab', { name: 'Choose child Ria', exact: true })).toBeVisible();
  await claim(parent, second, 'Ria');
  await expect(parent.getByText('Coach student: Fictional Ria → Your child: Ria', { exact: true })).toBeVisible();
  await parent.getByRole('checkbox', { name: 'This is the right coach and child', exact: true }).check();
  await parent.getByRole('button', { name: 'Request coach approval', exact: true }).click();
  await parent.getByRole('tab', { name: 'Parent Home', exact: true }).click();
  await expect(parent.getByText('Waiting for coach approval', { exact: true })).toBeVisible();
  await expect(parent.getByText(HELD_NOTE, { exact: true })).toHaveCount(0); // nothing before approval
  await coach.getByRole('button', { name: 'Refresh Parent requests', exact: true }).click();
  await expect(coach.getByText('Parent’s child: Ria · birth date: not provided', { exact: true })).toBeVisible();
  await coach.getByRole('checkbox', { name: 'I verified the guardian and child match for Fictional Ria', exact: true }).click();
  await coach.getByRole('button', { name: 'Approve Parent connection for Fictional Ria', exact: true }).click();
  await expect(coach.getByText('Connected. 1 held update delivered.', { exact: true })).toBeVisible();
  await expect.poll(() => store.pushes.length).toBe(1);
  expect(store.pushes).toEqual([{ endpoint: PUSH, payload: { title: 'Parent Plus', body: 'New update from your coach', url: '/parent' } }]);
  expect(store.pushes[0].payload.body).toBe('New update from your coach');
  expect(JSON.stringify(store.pushes)).not.toMatch(/Ria|Kabir|clay|kite/i);
  expect(delivered(store, RIA)).toEqual(['available_to_parent']); expect(delivered(store, KABIR)).toEqual(['awaiting_parent_link']);

  // Parent sees only own child's update; the other child's held update never appears.
  await parent.reload(); await expect(parent.getByText(HELD_NOTE, { exact: true })).toBeVisible();
  await expect(parent.getByText(OTHER_CHILD_NOTE, { exact: true })).toHaveCount(0);
  await expect(other.getByText(HELD_NOTE, { exact: true })).toHaveCount(0);

  // An update sent after connecting goes straight to this family.
  await sendUpdate(coach, 'Fictional Ria', LATER_NOTE); await expect.poll(() => delivered(store, RIA)).toEqual(['available_to_parent', 'available_to_parent']);
  await parent.reload(); await expect(parent.getByText(LATER_NOTE, { exact: true })).toBeVisible(); await expect(parent.getByText(OTHER_CHILD_NOTE, { exact: true })).toHaveCount(0);

  // Coach: Families shows Ria connected; "What this parent sees" lists Ria's updates only; disconnect ends access at once.
  await openFamilies(coach);
  await expect(coach.getByText('1 of 2 families connected', { exact: true })).toBeVisible();
  await expect(coach.getByLabel('Fictional Clay Class: 1 of 2 connected', { exact: true })).toBeVisible(); await expect(coach.getByText('50%', { exact: true })).toBeVisible();
  await expect(coach.getByText('1 update held for 1 family.', { exact: true })).toBeVisible();
  await coach.getByRole('button', { name: "Open Fictional Ria's family", exact: true }).click();
  await expect(coach.getByRole('button', { name: '‹ All families', exact: true })).toBeVisible();
  await expect(coach.getByText('New update from your coach', { exact: true })).toBeVisible();
  await expect(coach.getByText(LATER_NOTE, { exact: true })).toBeVisible(); await expect(coach.getByText(OTHER_CHILD_NOTE, { exact: true })).toHaveCount(0);
  await expect(coach.getByText('Only Fictional Ria’s information is shown. Nothing about other families.', { exact: true })).toBeVisible();
  await expect(coach.getByRole('heading', { name: 'Fictional Ria · Fictional Clay Class', exact: true })).toBeVisible(); // v4: child · batch
  await coach.getByRole('button', { name: 'Disconnect parent', exact: true }).click();
  await expect(coach.getByText('Parent access ends at once. Held updates are not delivered.', { exact: true })).toBeVisible();
  await coach.getByRole('button', { name: 'Disconnect now', exact: true }).click();
  await expect(coach.getByText('0 of 2 families connected', { exact: true })).toBeVisible();
  expect(store.links.map(l => l.active)).toEqual([false]); expect(delivered(store, RIA)).toEqual(['cancelled', 'cancelled']);
  await parent.reload(); await expect(parent.getByRole('tab', { name: 'Choose child Ria', exact: true })).toBeVisible();
  await expect(parent.getByText(HELD_NOTE, { exact: true })).toHaveCount(0); await expect(parent.getByText(LATER_NOTE, { exact: true })).toHaveCount(0);
  expect(store.pushes).toHaveLength(1); // no push after disconnect
  await Promise.all([coachCtx, parentCtx, otherCtx].map(c => c.close()));
});
