// 15056 and 15162, reproduced on ad7ceaf80, NOT FIXED.
// 15056: flagsOf (voice-draft/splitByChild.ts, the live rule, not to be changed) takes "punch(ed|es)" for harm; SPORT in _shared/review/safe.ts takes out kicks but no punches. In Hindi "punch maara" is harm too: GOAL has kick and shot, not punch.
// Read first: 746234502 and 0542913b2. A "practised punches" form was built and taken out again by P314; the test deleted there holds 17 sentences that must stay harm ("... on Aarav", "... today, on Aarav", "papa punches.").
// 15162: src/shared/childNames.ts, soundOf makes "ee" an i and leaves "e", so Reehan (rihan) is not Rehan. Rihan, Reihan and Raehan pass as well. Idea, not tried: in LATIN_SPELT e before h and a vowel is i (not before a consonant: Mehta is no Mita).
// The database has the same rule, coach_private.name_spelt (last in supabase/candidates/202612252300_v6_names_joined.sql): it needs a new candidate file and a parity test. "mera" must not become a question for every Mira.
// Run from the root: mkdir -p tests/tmp/p372, copy this file there as x.test.ts, PROBE_OUT=/tmp/out.txt npx vitest run tests/tmp/p372; then remove tests/tmp.
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { sortWords } from '../../../src/v6/review/sort';
import { toParent } from '../../../src/v6/memory/rules';
import { safetyOf } from '../../../supabase/functions/_shared/review/safe';
import { namesIn } from '../../../src/shared/childNames';
it('probe', () => {
  const ch = [['rehan','Rehan Khan'],['tanmay','Tanmay Rao'],['aarav','Aarav Patil'],['mira','Mira Shah']].map(([id,name])=>({id,name}));
  const ctx = { children: ch, everyone: [], activities: [], skills: [], way: 'said' } as never;
  const out: string[] = [];
  for (const w of ['Rehan hit Aarav.','Rehan ne Aarav ko maara.','रेहान ने आरव को मारा।','रेहान ने आरव को धक्का दिया।','रेहान और आरव लड़ रहे थे।','रेहान और आरव झगड़ रहे थे।','Rehan aur Aarav lad rahe the.','rehan ne aarav ko maara','rehan aur aarav ne ladai ki','रेहान रो रहा था।','रेहान को चोट लगी।','रेहान गिर गया।','आरव ने रेहान को पीटा।','तन्मय ने मीरा को लात मारी।','मीरा के पापा उसको मारते हैं।','Rehan and Aarav fought.','Rehan and Aarav were fighting.','Tanmay and Mira fell and cried.','उसने आरव को मारा।','बच्चे लड़ रहे थे।','रेहान व आरव लड़े','रेहान-आरव लड़ रहे थे','रेहान, आरव रो रहे थे','तन्मय को चोट लगी और मीरा रोई','Rehan/Aarav fought','रेहान आरव से लड़ा'])
    out.push(w + ' => ' + JSON.stringify(sortWords(w, ctx).map(l => [l.section, l.student, l.ask, l.unknown, l.safety, l.text])));
  for (const w of ['Rehan practised punches.','Rehan punched the pad ten times.','Rehan punched the bag.','Good punch.','We did ten punches.','Rehan punched Aarav.','Rehan punched.','Rehan punched the boy.','Rehan got punched.','Rehan ne pad ko punch maara','Rehan ne punch maara','Rehan ne Aarav ko punch maara','पंच अच्छा था','रेहान ने पंच मारा','रेहान ने आरव को पंच मारा','Rehan punched at him','Rehan threw a punch at Aarav','He punched the wall in anger','Rehan kicked the pad.','He threw a punch.']) out.push(w + ' => ' + safetyOf(w));
  for (const w of ['Reehan played','Rehan played','Reihan played','Rehaan','Reehaan','Rihan','Raehan','Rehann','Rhehan','Aaraav','Arav','Areav','Meera','Miraa','Taanmay','Tenmay','Tanmey','Kabeer','Kabir']) out.push(w + ' names: ' + JSON.stringify(namesIn('Look how ' + w + ' today', ['Rehan Khan','Aarav Patil','Mira Shah','Tanmay Rao','Kabir Sen'])));
  writeFileSync(process.env.PROBE_OUT!, out.join('\n'));
});
