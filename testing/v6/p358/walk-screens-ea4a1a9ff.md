# `v6.6/walk-screens` ea4a1a9ff (P354): CHANGES NEEDED

P358, 28 Dec 2026. One commit on 81b1c40c1: after a change on this phone Home is right at once, or reads first.

**HIGH, the check would be red.** `tests/v6-outbox-students-plan.test.ts:49`, "nothing here can reach a parent or touch money: the kinds are fixed", fails every time; on 81b1c40c1 it passes (16 of 16). It reads the text of the `senders: {...}` line of `src/v6/outbox/live.ts`, which now begins `attendance: attendance as Sender`. Repair: leave `attendance: createAttendanceSender({...})` in that line and tell Home inside it, or let the test read every key of `senders`. The guard must stay as strict as it is.

**The app side looks right**
- I listed every database function the app names in `src` and put each through `changesHome`. I found no write that Home shows among those that keep it, and no read Home makes that would empty its own memory.
- An answer that began before the change is not kept; a change without an answer also makes Home read; without a connection the old Home is still there.
- Marks join Home only after the server has them; the ones that wait stay with the phone's own list.

**Ran:** typecheck clean; browser 60 of 60 (walk-changed, walk-back, seen-offline, today-faults); unit 153 of 154 (seen, today-changes, outbox), the one above. **NOT RUN to the end:** `npm run check`: stopped at my 10 minute limit in the unit part; running again. A real phone, Safari, the hosted database: NOT RUN.
