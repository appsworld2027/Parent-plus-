# 01 Vision, strategy, principles and success measures

## 1. The problem in one paragraph
Small coaches (a phonics tutor in a society, an art or craft teacher at home, a rented-hall dance coach) hold years of teaching judgement in their heads. Parents cannot see it, so value is invisible and families quietly leave. The coach has no spare minutes: any record-keeping happens while children pack up or after the family's dinner. WhatsApp groups are noisy and mix children's information, fee talk and chatter in one place, which is neither private nor safe for children's content. Existing school and academy software assumes front desks, syllabi and staff. A one-person teacher needs the opposite: almost no typing, no forced curriculum, and a safe place where each parent sees only their own child.

## 2. Vision and promise
"Teach your way. We make it visible. About a minute a class." Parent Plus is the secure place where a home tutor and a child's family share what happened, what is next and what to practise. The tutor speaks; the app drafts; the tutor approves; the parent sees only their child.

## 3. Founder decisions that shape everything (3 and 4 Dec 2026)
1. Target: home and society tutors (phonics, art, craft, dance, sport basics), and small studios. Academies are served by the same features but are not the design centre.
2. Child reports and content go only inside Parent Plus, never WhatsApp. WhatsApp remains for non-child items: class page link, info sheet, fee reminders, trial replies, parent invite link (default, DEBT-18).
3. Feedback by voice: tutor speaks, AI drafts per child, tutor approves. Free transcription provider now; Paid built but off (DEBT-17).
4. Coach side built end to end first, then Parent side. Reuse built code; no clean slate.
5. Free for coaches; every coach has one own academy and may also join others (Onboarding v2, D-ONB-14, replaces "one academy per tutor"); UPI payment by plain link confirmed by the tutor; no new paid service.
6. Fictional data until launch; lawyer-reviewed parent consent before real families (DEBT-19).
7. Speed and go-to-market over perfection; parked decisions become launch gates, not build gates.

## 4. Principles (use to settle design arguments)
1. **Speak, do not type.** Every input that can be a tap or a voice note must be.
2. **Tutor always approves.** AI proposes. Nothing reaches a parent unseen. Nothing is invented.
3. **Quiet by default.** Content-free notifications. No streaks, no scores, no ranks, no comparisons.
4. **One child, one story.** Each parent sees only their child; one child's name never appears in another child's content.
5. **Method belongs to the coach.** Teaching Path captures their way; the app never imposes a syllabus.
6. **Teaching windows, not child deadlines.** "Often months 3 to 6" describes the class, not a promise about a child.
7. **Honest states.** Never show success while loading or failed; never claim delivery we cannot know.
8. **Safe first.** Safety facts are private to staff; silence never means "no allergy"; media needs recorded consent.
9. **Records, not payments.** The app records money received elsewhere; the tutor confirms UPI.
10. **Reuse before rebuild.** New work is additive.

## 5. Strategy
**Wedge.** The one-minute class and the voice note: the fastest route to a visible, parent-valued update with the least tutor effort. Everything else (attendance, fees, schedule) exists so the update has the right children, dates and context.
**Why parents join.** Because that is where their child's updates, photos, next class and receipt are. The tutor's job is to invite; the app's job is to make joining one tap.
**Core risk.** Because child content is in-app only, parent adoption is the bottleneck. If parents do not connect, the tutor will fall back to WhatsApp. Mitigations: invite at trial acceptance, QR on class page and printed poster, an invite message containing no child content, "held until connected" delivery for 30 days, a visible "families connected" ring, and a single-tap re-invite.
**Distribution.** Coach-shared Class Page link (no public directory, no ratings, no paid placement; note: a coach-side academy lookup exists, discoverable only by the academy's choice and under the guardrails of ONB-R26, see `../onboarding-v2/SPEC.md`), word of mouth inside a society, tutor-to-tutor referral later (P12.1).
**Business model (open).** Free for coaches now. Candidates after validation: parent-paid premium (progress book, portfolio export), venue or society plans, optional paid transcription tier. No coach fees at launch.

## 6. Success measures
North star: **weekly children with an approved update seen by a parent**.
| Stage | Measure | Target for pilot (to validate) |
|---|---|---|
| Activation | Coach creates a class and marks first attendance within 24 hours of sign-up | 70% |
| Habit | Coaches who run at least 3 one-minute classes in week 2 | 50% |
| Effort | Median time from "stop recording" to "approve all" | under 90 seconds for a batch |
| Adoption | Families connected / enrolled children after 4 weeks | 60% |
| Value | Approved updates opened by a parent within 48 hours | 60% |
| Retention | Children still enrolled after 3 months (coach-reported cohort) | improve vs coach baseline |
| Trust | Zero child-content messages leaving the app; zero wrong-recipient incidents | 0 |
| Support | Cases per 100 coaches per month | track |
Measures are defined in `10-roadmap-risks-decisions.md`. No measure may use child names or free text.

## 7. Non-goals
Marketplace, directory, ratings, paid placement, lead fees; online payments inside the app (later, S3.2); child scores, certificates, streaks; syllabus library written by us; chat with strangers; video calls; school integrations; phone-number OTP sign-in (paid SMS; deferred); multi-academy ownership per tutor (My Week reads other academies' times only).

## 8. Anti-goals (failure even if it works technically)
A tutor spends more than two minutes per class on the app. A parent sees another child's name or photo. A message about a child is sent through WhatsApp. The app implies a child is "behind". The app makes a coach look generic.
