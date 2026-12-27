-- CANDIDATE (P291 for P125, V6 lane W7; QA-DEF-13563; asked for and tried by P266). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612251100_v6_class_kit_checked, and RIGHT AFTER the app that calls the checked functions is live. Not before: the app from before would then save no answer at all.
-- WHY: a page left open from before still calls the old functions, and its "Yes" goes over a "Not yet" nobody there has seen. Until this file is applied the defect remains for those pages.
-- WHAT: takes the right to call the two old functions away from signed-in people. Such a page then reads "Only the academy can change this" and saves nothing; opened again it works.
--   The checked functions go on calling the old ones with their own rights. No data changed, re-runnable.
-- ROLLBACK: grant execute on function public.save_class_kit(uuid, text[], boolean), public.save_class_ages(uuid, text) to authenticated;
revoke execute on function public.save_class_kit(uuid, text[], boolean), public.save_class_ages(uuid, text) from authenticated;
