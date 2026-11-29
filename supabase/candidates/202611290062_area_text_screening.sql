-- Additive. Independent review round 3 (medium): the area field was not screened by coach_private.page_text_ok, so non-ASCII digits (fullwidth, Thai, circled, mathematical) could carry a phone number onto the public coach page. Screening aid, not a guarantee.
alter table public.coach_pages drop constraint if exists coach_pages_area_text;
alter table public.coach_pages add constraint coach_pages_area_text check (coach_private.page_text_ok(area)) not valid;
