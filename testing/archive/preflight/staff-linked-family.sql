-- Parent Plus Staff + linked-family fixture preflight (catalog metadata only).
-- Execute only via the confirmed non-production parentplus-dev project
-- zcgcnycnanqkbdlwojln. This query neither reads user rows nor runs the RPCs.
-- Every row must return PASS before preparing synthetic fixture journeys.
-- PASS here verifies schema prerequisites, not access policies, roles,
-- application behavior, delivery, deployment SHA, or deletion/cleanup.
WITH expected_tables(relation, columns) AS (
  VALUES
    ('academies', ARRAY['id','owner_id']),
    ('batches', ARRAY['id','academy_id']),
    ('students', ARRAY['id','academy_id']),
    ('student_contacts', ARRAY['student_id','academy_id','email']),
    ('enrolments', ARRAY['academy_id','student_id','batch_id']),
    ('academy_assistant_invites', ARRAY['id','academy_id','created_by','redeemed_by']),
    ('academy_assistants', ARRAY['id','academy_id','user_id']),
    ('academy_assistant_batches', ARRAY['assistant_id','academy_id','batch_id']),
    ('parent_families', ARRAY['id','owner_id']),
    ('family_children', ARRAY['id','family_id']),
    ('parent_connection_requests', ARRAY['id','academy_id','family_id','link_id']),
    ('parent_coach_links', ARRAY['id','academy_id','student_id','family_id','child_id',
                                 'parent_user_id','coach_approved_at','approval_request_id'])
),
expected_rpcs(signature, authenticated_allowed) AS (
  VALUES
    ('create_assistant_invite(uuid,uuid[],integer)', true),
    ('redeem_assistant_invite(text)', true),
    ('assistant_my_access()', true),
    ('issue_parent_link_invite(uuid,uuid,text)', true),
    ('preview_parent_link(text)', true),
    ('claim_parent_link(text,uuid)', true),
    ('review_parent_connection_request(uuid,boolean)', true),
    ('qa_cleanup_parent_plus_run(uuid,uuid,uuid,uuid,uuid)', false)
),
table_checks AS (
  SELECT 'table' AS kind, e.relation AS subject,
         coalesce(c.relkind = 'r' AND c.relrowsecurity AND e.columns <@ ARRAY(
           SELECT a.attname::text FROM pg_catalog.pg_attribute a
           WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
         ), false) AS passed
  FROM expected_tables e
  LEFT JOIN pg_catalog.pg_class c ON c.oid = pg_catalog.to_regclass('public.' || e.relation)
),
rpc_checks AS (
  SELECT 'rpc' AS kind, e.signature AS subject,
         coalesce(
           pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE') = e.authenticated_allowed
           AND NOT pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE')
           AND pg_catalog.has_function_privilege('service_role', p.oid, 'EXECUTE')
           AND (e.authenticated_allowed OR p.prosecdef),
           false
         ) AS passed
  FROM expected_rpcs e
  LEFT JOIN pg_catalog.pg_proc p ON p.oid = pg_catalog.to_regprocedure('public.' || e.signature)
)
SELECT kind, subject, CASE WHEN passed THEN 'PASS' ELSE 'FAIL' END AS status
FROM (SELECT * FROM table_checks UNION ALL SELECT * FROM rpc_checks) checks
ORDER BY kind, subject;
