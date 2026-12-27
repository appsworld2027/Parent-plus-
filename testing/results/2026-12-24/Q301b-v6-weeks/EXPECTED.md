# Q301b: what must be true on each day (written before the first run)

Clock: Monday 28 December 2026 to Monday 4 January 2027, India time, the same in browser and database. Source of the expectations: 01-PRODUCT-SPEC (V6-R-15 to 22), the 12 stages of the prototype, 05-DECISIONS sections 7, 13, 15 and 18.

## W1. New home tutor, drawing (Kavya Nair): Beginners Mon Wed Fri 4 PM, Weekend Sat 10 AM; 4 sessions a week
| When | Done | Must be true |
|---|---|---|
| Mon 09:00 | signs up, week, four children, course | next class Mon 4 – 5 PM in 7 h; 4 students, course confirmed; nothing "taught"; no "weeks in a row" |
| Mon 16:10 | opens the app, marks 3 present and 1 absent | class in progress, 50 min; 3 of 4 marked present |
| Mon 17:05 | ends the class, sends feedback for one child | "That's 1 this week"; next step is feedback, and after sending it is not asked again; next class Wed |
| Tue 10:00 | rest day | next class Wed 4 – 5 PM; 1 of 4 this week at most; no class on Tue |
| Wed 09:00 to 20:00 | no connection from 09:05 to 18:00; marks the class at 16:15 | nothing is claimed as saved; after 18:00 the marks are in the database once; 2 of 4 |
| Thu 11:00 | new child in Weekend; monthly fee | 5 children; the child has the class Weekend; the fee is owed for January, not for December |
| Fri 08:00 | cancels today's class: New Year | this date only; next class Sat 10 AM; the cancelled class counts neither as taught nor as planned |
| Sat 10:15 | teaches Weekend, 1 child | class in progress with 1 child; afterwards 3 this week |
| Sun 18:00 | looks at Today, At a glance, Growth | next class Mon 4 Jan; numbers equal the database; course still week 1 |
| Mon 4 Jan 09:00 | new week | 0 taught this week; week 2 of 4 |

## W2. Academy owner (Meera Rao, gymnastics) with three coaches: Asha has Beginners (Mon Wed Fri 4 PM), Bilal has Advanced (Tue Thu 5 PM), Chitra has Seniors (Sat 9 AM)
| When | Done | Must be true |
|---|---|---|
| Mon 09:00 | owner sets up, invites three; they join; children in each class | each coach sees only the own class; the owner sees all; no second academy; coaches see no fees |
| Mon 16:10, 17:05 | Asha teaches, writes feedback | the owner's Today and bell say that one update waits; Asha's does not say it was sent |
| Tue | owner approves; Bilal teaches at 17:10 | after approval nothing waits; Asha's next class Wed, Bilal's Thu |
| Wed | Asha has no connection while teaching; owner looks meanwhile | the owner sees no marks before the connection returns, then the true number |
| Thu | Bilal cancels; new child for Chitra; a fee is paid in cash | Bilal's next class is Tue 5 Jan; the owner sees the cancelled class; Chitra sees the child; the paid fee is no longer due |
| Fri, Sat | Asha and Chitra teach | counts per coach are the coach's own |
| Sun, Mon 4 Jan | all four look at Today | next class of each is right; Asha's course is in week 2; the owner's numbers equal the database |
