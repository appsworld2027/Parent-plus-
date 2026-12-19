const R=require('./recbase');
const B='Backend auth/DB unreachable from 18:00 UTC-ish onward (GET /auth/v1/health 40 s timeout x4, Supabase MCP execute_sql "connection timeout", about 15 minutes); no retry succeeded';
const nr=(id,ref,ph,exp,steps,why)=>({row_id:id,plan_ref:ref,phase:ph,surface:'Preview, owner 390px',expected_before_run:exp,steps,actual:'Not executed.',status:'BLOCKED',reason_if_not_pass:why||B,severity_guess:''});
R([
nr('Q74-J5-11','J-AO-5-V4+ (7.08 Use/Delete saved scenario, reload persistence)','5 Money','Use restores batches/learners/fee into the simulator; Delete removes the row; saved list survives reload.','Simulator > Use / Delete / reload.'),
nr('Q74-J5-12','J-AO-5-V4+ (7.05 per-hour after weekly class)','5 Money','After a class with times exists, simulator shows a per-hour figure that equals monthly revenue / monthly teaching hours.','Reload simulator after the 18:00-19:00 class was saved (class saved OK in J5-10).'),
nr('Q74-J5-13','J-AO-5-V4+ (money: real fee plan vs simulator)','5 Money','Setting a real batch fee in Fee plan is picked up by simulator "From your data" and the original scenario still opens.','Fees > Fee plan > set fee; reopen simulator.'),
nr('Q74-J4-17','J-AO-4-V4+ (14.06 batch-level plan, 15.06 monthly report, 13.10 programme summary)','4 Feedback and parent communication','Weekly plan approval and monthly report preview show only connected child text; parent programme summary matches the approved roadmap.','Studio > family updates suggestions > approve; Reports.'),
nr('Q74-J4-18','J-AO-4-V4+ (staff cannot approve/read other coach feedback)','4 Feedback and parent communication','Invited staff coach cannot read the owner persona or other batches\' drafts.','Invite staff, sign in as staff.'),
nr('Q74-J6-01','J-AO-6-V4+ (8.01, 8.06, 8.07, 8.09 page draft, programme and batch showcase, location)','6 Growth','Owner opens My Class Page, sees an auto draft, adds programme/batch showcase with seat counts only if entered, sets teaching mode, saves.','Menu > My Class Page.'),
nr('Q74-J6-02','J-AO-6-V4+ (8.12, 9.09 publish, link, QR, unpublish)','6 Growth','Publish gives a working /c link and QR; unpublish makes the old link stop working.','Publish > guest opens link > unpublish > guest reopens.'),
nr('Q74-J6-03','J-AO-6-V4+ (10.11 enquiry inbox, consent, 10.14 stats)','6 Growth','Guest enquiry with consent appears in the owner Trials inbox and page counts rise.','Guest submits enquiry > Menu > Trials; page stats.'),
nr('Q74-J8-01','J-AO-8-V4+ (16.09, 1.10, 2.10 persona settings, consent, reset theme)','8 Account lifecycle','Persona settings, theme preview/reset and consent controls work and persist.','Settings and account > persona; reset theme.'),
nr('Q74-J8-02','J-AO-8-V4+ (16.10 entitlement gating, staff cannot read owner persona)','8 Account lifecycle','Staff account cannot read the owner coach_persona and gated features hide.','Invite staff; REST read coach_persona as staff.'),
]);
