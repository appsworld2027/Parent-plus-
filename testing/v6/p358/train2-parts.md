# Parts of train 2, P358, 28 Dec 2026

| Commit | Verdict |
|---|---|
| `v6.6/review-names` 2c08a8428 | MERGE |
| `v6.6/screens-home` 4558a5f62 | MERGE |
| `v6.6/screens-class` 5ab82d69c | MERGE |
| `v6.6/screens-student` 8d66af4fc | MERGE, joined with 0cd6456d9 or newer |
| `v6.6/founder-pack` d07b20592 | MERGE |

Only the changes since my last verdict on each.

- **review-names 2c08a8428**, tried on `v6.6/join-next` 6fac2f9f4: 0 of 154 sentences with a classmate in Hindi letters reach another child's page or a parent; the child's own name and mixed sentences stay; 28 cases of the outbox on the real SQL, no word lost; a class with ticks only comes back.
- **screens-home 4558a5f62**: a class that was told and only not reviewed gives way while messages wait for approval. Read; two unit test files 84 PASS; typecheck. Its browser tests NOT RUN by me at this commit.
- **screens-class 5ab82d69c**: with Diya Patel out of the class, "Give Diya Patel more time", "Give Diya more time" and "दिया को और समय दें" go, "Next time I will start earlier" stays though a Will is in the academy; with another Diya in the class "Give Diya more time" stays. "None from you yet" for all but the owner; the button waits for the answer. Typecheck. Its browser tests NOT RUN by me at this commit.
- **screens-student 8d66af4fc**: all seven sentences with a classmate's name are left out of the draft; changed review words stay with their child (read, and the lane's test); two classes of one name on one day carry their time. 120 unit tests, typecheck, feedback and student in the browser 137 PASS. LOW left: Earlier reviews do not name the class; "Pictures you shared" comes late.
- **founder-pack d07b20592**, P314's question: **the ordinary comparison is as strict as before.** Every new line in `compare.ts` and `gallery.ts` works only when `V6_GALLERY` is set, or picks the sentence with Home or Today by the version compared. One thing holds for every run: the ring around Record is put at its start on both sides before the picture. It is a moving ring; `record-bar.spec.ts` asks how it turns. The train's `pixels.ts` also leaves out the soft light behind Record, which `parts.spec.ts` compares; when joining keep the train's file. The twelve steps for the founder: the sentences quoted in them that I looked up stand in the app's wording, and the example of step 5 is sorted exactly as it says. No key in the files. NOT RUN: building the founder's pages and the workbook.
