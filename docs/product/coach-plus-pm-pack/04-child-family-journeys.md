# 04 The child's journey with the coach, and what the family sees

Eleven stages, from first enquiry to leaving or graduating. For each: what the child experiences, what the coach does, what the parent sees in Parent Plus, data created, and risks. The prototype v4 has a "Child story" screen and five sample children, each at a different stage.

| # | Stage | Child experiences | Coach does | Parent sees (in app) | Data created | Risks and rules |
|---|---|---|---|---|---|---|
| 1 | Enquiry | Nothing yet | Receives enquiry via Class Page or hears by word of mouth | Class Page: about, ages, seats open, trial terms; no address | Visitor request (child first name, age, parent first name) | No exact address; no child surname; request rate-limited |
| 2 | Trial | Visits once; meets coach | Accepts, proposes time or declines; seat held 48 h | Trial status and time; what to bring | Trial request, seat hold | Seat not held forever; duplicate request blocked |
| 3 | Enrolled | Becomes part of a batch | Enrols with parent confirmation; first invoice set; invite sent | Invitation to connect; class times; fee plan | Child record, enrolment, invoice, invite | No merge by name; capacity respected; consent not assumed |
| 4 | Settling in (first 4 classes) | Learns routine; may be shy | Notices small first signs; checks safety card | First update arrives after class 2 or 3 | Attendance, observations, safety card | Never say "slow" or "behind"; only what was seen |
| 5 | Regular | Attends weekly | Attendance; one-minute class; voice feedback | Updates, photos (consented), attendance, next class, fees, receipts | Updates, media, marks | Only own child; content-free push |
| 6 | Absence | Misses classes | Marks Absent or Excused; kind check-in after two; make-up if eligible | Absence shown without blame; make-up offer | Marks, make-up record | No prediction, no "dropout risk" wording; check-in names the child only in app |
| 7 | Progress moments | Finishes a piece; reads a line; learns a step | Taps skills; approves milestone; adds home idea | Milestone, monthly card, portfolio | Observations, card, media | Cards compare no child; thin month says so |
| 8 | Money in the middle | Unaffected | Records receipt; reminder; credit; dispute | Invoice, UPI link, receipt | Receipts, reversals | Reminder to one family only; no shame wording |
| 9 | Change | Rain, venue closed, coach unwell | One-tap cancel and in-app notice | Notice with next step; calendar updated | Cancellation, notice state | Reason about coach health never shared |
| 10 | Pause or leave | Stops attending | Pause (holiday), leave with end date, transfer | Access ends or pauses; history kept per rule | Enrolment end, archive | Parent access off at once; history retention rule open (D-27) |
| 11 | Return or graduate | Rejoins or moves up | Resume; transfer to next batch; farewell card | Year in review (optional) | Resumed enrolment | Return does not re-enable parent access without new approval |

## Five sample children in the prototype
| Child | Stage | Why chosen | Scenarios |
|---|---|---|---|
| Aditya, 5 | 2 Trial requested | Seat hold, propose time, decline | S-09 S-10 |
| Ria, 4 | 5 Regular, peanut allergy | Safety card, consent, content-free push | S-17 S-23 |
| Aarav, 5 | 6 Absence (two absences) | Kind check-in, make-up | S-37 S-35 |
| Kiara, 6 | 8 Money (overdue) | Reminder, part payment, dispute | S-29 S-31 |
| Zoya, 7 | 10 Leaving | End date, history, parent access off | S-41 |

## Family connection (parent app side, minimum for Coach)
1. Coach invites: a link containing coach name and class name only.
2. Parent opens, signs in with verified email, claims a child by first name and age.
3. Coach sees the claim, checks it, approves or rejects. Nothing visible until approved.
4. Parent sees only their child: next classes, attendance, updates, receipts. Disconnect ends access immediately.
5. Siblings: one account, two children; each child's content is separate.
6. Held updates: approved updates for an unconnected family are held up to 30 days and delivered once the family connects (coach sees "held for N families").
