import csv
p='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q78-redteam-1-isolation-privacy/DEFECT_DRAFTS.csv'
w=csv.writer(open(p,'w',newline=''))
w.writerow(['draft_id','title','severity','expected','actual','repro_steps','evidence','rows','privacy_or_money_impact'])
w.writerow(['Q78-D1','Class media accepts non-image bytes declared as a PNG and hands them to the family as a ready photo','S3',
 'finish_class_media (or storage) verifies the stored bytes are the declared image type (magic bytes) before the media is marked ready and can be attached to parent feedback; otherwise serves with X-Content-Type-Options: nosniff',
 'Owner prepared a PNG media row, uploaded 70 bytes of HTML+script with Content-Type image/png, finish_class_media returned success, class_media.state=ready, queue_parent_feedback accepted it, the connected parent got a signed URL (HTTP 200, content-type image/png, no x-content-type-options header). Reproduced twice (2 media ids). Content-type text/html and image/svg+xml uploads are correctly refused (415) and oversize/unprepared/cross-academy/parent/anon writes are refused.',
 '1) coach signs in; 2) rpc prepare_class_media(photo,image/png,size=N) for a consented child; 3) POST /storage/v1/object/parentplus-class-media/<path> body=<html><script>..</script> padded to N bytes, Content-Type image/png; 4) rpc finish_class_media -> 200; 5) queue_parent_feedback with selected_media -> 200; 6) parent POST object/sign -> 200, GET -> image/png with no nosniff. Modern browsers do not run script from an image/png response, so practical risk is low; client-side classMediaType checks magic bytes but the server does not.',
 'evidence/adv47_magic_run1.json; evidence/adv47_magic.json; scripts/m3.mjs','ADV-47.7; ADV-47.7-rerun','N'])
