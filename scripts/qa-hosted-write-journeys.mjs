import { randomBytes } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const mode = process.argv[2];
const projectId = 'zcgcnycnanqkbdlwojln';
const baseUrl = (process.env.QA_DEV_SUPABASE_URL || ('https://' + projectId + '.supabase.co')).replace(/\/+$/, '');
const key = process.env.QA_SECRET || '';
const runId = (process.env.QA_RUN_ID || '').replace(/[^A-Za-z0-9-]/g, '-');
const fixtureDir = process.env.QA_FIXTURE_DIR || 'qa-results/write-journeys/private';
const manifestPath = path.join(fixtureDir, 'fixtures.json');
const sessionPath = path.join(fixtureDir, 'sessions.json');
const summaryPath = process.env.QA_FIXTURE_SUMMARY_FILE || 'qa-results/write-journeys/fixture-summary.json';
const domain = 'example.test';

function requireRunId() {
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{2,50}$/.test(runId)) throw new Error('A unique QA_RUN_ID is required.');
}
function requireSecret() {
  if (!key.startsWith('sb_secret_')) throw new Error('Missing SUPABASE_DEV_QA_SECRET_KEY; expected a DEV secret key.');
  const url = new URL(baseUrl);
  if (url.hostname !== projectId + '.supabase.co' || url.protocol !== 'https:') throw new Error('Refusing to use any Supabase project other than parentplus-dev.');
}
async function authRequest(pathname, method, body) {
  const response = await fetch(baseUrl + '/auth/v1' + pathname, {
    method, redirect: 'error',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20000)
  });
  const text = await response.text();
  if (!response.ok) throw new Error('Supabase Auth ' + method + ' ' + pathname.split('?')[0] + ' returned HTTP ' + response.status + '.');
  return text ? JSON.parse(text) : null;
}
async function restRequest(pathname, method, body) {
  const response = await fetch(baseUrl + '/rest/v1' + pathname, {
    method, redirect: 'error',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20000)
  });
  const text = await response.text();
  if (!response.ok) throw new Error('Supabase DEV data API ' + method + ' ' + pathname.split('?')[0] + ' returned HTTP ' + response.status + '.');
  return text ? JSON.parse(text) : null;
}
async function rows(table, filters) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) query.set(name, String(value));
  return (await restRequest('/' + table + '?' + query.toString(), 'GET')) || [];
}
async function revokeSession(session) {
  const logout = await fetch(baseUrl + '/auth/v1/logout?scope=global', {
    method: 'POST', redirect: 'error',
    headers: { apikey: key, Authorization: 'Bearer ' + session.access_token },
    signal: AbortSignal.timeout(20000)
  });
  if (!logout.ok && ![400, 401, 403].includes(logout.status)) throw new Error('Global sign-out failed for a run-owned Auth session (HTTP ' + logout.status + ').');
  const refresh = await fetch(baseUrl + '/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', redirect: 'error',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
    signal: AbortSignal.timeout(20000)
  });
  if (refresh.ok) {
    const renewed = await refresh.json().catch(() => null);
    if (renewed?.access_token) {
      await fetch(baseUrl + '/auth/v1/logout?scope=global', {
        method: 'POST', redirect: 'error',
        headers: { apikey: key, Authorization: 'Bearer ' + renewed.access_token },
        signal: AbortSignal.timeout(20000)
      }).catch(() => {});
    }
    throw new Error('A run-owned refresh token remained valid after global sign-out; the unexpected renewed session was revoked and the Auth user is retained for recovery.');
  }
  if (![400, 401, 403].includes(refresh.status)) throw new Error('Refresh-token revocation could not be verified (HTTP ' + refresh.status + ').');
}
async function writeSummary(value) {
  await fs.mkdir(path.dirname(summaryPath), { recursive: true });
  await fs.writeFile(summaryPath, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
}
function fixtureRow(role, account, extras, cleanupStatus) {
  return {
    role,
    email: account?.email || '',
    display_name: ({ Coach: 'Fictional QA Coach', Parent: 'Fictional QA Parent', Staff: 'Fictional QA Staff' })[role] || 'Fictional QA User',
    academy: extras.academyName || '',
    child: extras.childName || '',
    account_status: account ? (account.emailConfirmed ? 'CREATED + EMAIL CONFIRMED' : 'CREATED; CONFIRMATION NOT VERIFIED') : 'NOT CREATED',
    credential_status: account ? 'TEMPORARY; NOT INCLUDED IN REPORT' : 'NOT GENERATED',
    cleanup_status: account ? cleanupStatus : 'NOT CREATED',
    auth_user_id: account?.id || '',
    academy_id: extras.academyId || '',
    family_id: extras.familyId || '',
    entity_type: '',
    entity_id: '',
    created_by_scenario: '',
    consumed_by_scenarios: '',
    notes: ''
  };
}
async function provision() {
  requireRunId();
  requireSecret();
  if (process.env.QA_ALLOW_FICTIONAL_EMAILS !== 'true') {
    throw new Error('Fictional QA identities are disabled. The DEV-only workflow must pass its one-time founder-approved run-request gate before provisioning.');
  }
  await fs.mkdir(fixtureDir, { recursive: true });
  const manifest = { run_id: runId, project_id: projectId, email_domain: domain, accounts: {} };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
  for (const role of ['coach', 'parent', 'staff']) {
    const email = 'qa-' + role + '-' + runId.toLowerCase() + '@' + domain;
    const password = randomBytes(32).toString('base64url') + 'Aa1!';
    const user = await authRequest('/admin/users', 'POST', { email, password, email_confirm: true });
    if (!user?.id) throw new Error('Supabase did not return an Auth user ID for the fictional ' + role + ' account.');
    // Persist the user ID before checking confirmation so cleanup can still remove
    // an account if Supabase returns an unexpected confirmation state.
    manifest.accounts[role] = { id: user.id, email: user.email || email, password, emailConfirmed: !!user.email_confirmed_at };
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 });
    if (user.email !== email || !user.email_confirmed_at) {
      throw new Error('Supabase did not return the expected confirmed fictional ' + role + ' account.');
    }
    process.stdout.write('::add-mask::' + password + '\n');
    if (process.env.GITHUB_OUTPUT) {
      await fs.appendFile(process.env.GITHUB_OUTPUT,
        role + '_user_id=' + user.id + '\n' +
        role + '_email=' + email + '\n' +
        role + '_password=' + password + '\n');
    }
    console.log('PASS: Supabase DEV provisioned a confirmed fictional ' + role + ' identity; no email was sent.');
  }
  console.log('PASS: three run-scoped @example.test Coach, Parent and Staff identities are ready for actual application sign-in.');
}
async function cleanup() {
  requireRunId();
  requireSecret();
  let manifest;
  try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')); }
  catch {
    await writeSummary({
      run_id: runId, project_id: projectId, fictional_email_domain: domain,
      account_provisioning: 'No fictional accounts were provisioned in this run.',
      data_mutation: 'No QA fixture mutation was recorded.',
      cleanup_status: 'NOT REQUIRED', session_revocation: 'NOT REQUIRED', fixture_rows: []
    });
    await fs.rm(sessionPath, { force: true });
    console.log('No fixture manifest exists; there are no run-owned Auth users to clean up.');
    return;
  }
  const coach = manifest.accounts?.coach || null;
  const parent = manifest.accounts?.parent || null;
  const staff = manifest.accounts?.staff || null;
  const accounts = [['coach', coach], ['parent', parent], ['staff', staff]].filter(([, account]) => !!account);
  if (!accounts.length) {
    await writeSummary({
      run_id: runId, project_id: projectId, fictional_email_domain: domain,
      account_provisioning: 'No fictional Auth account was created; provisioning failed before any run-owned user existed.',
      data_mutation: 'No application fixture mutation was recorded.',
      cleanup_status: 'NOT REQUIRED', session_revocation: 'NOT REQUIRED', fixture_rows: []
    });
    await fs.rm(manifestPath, { force: true });
    await fs.rm(sessionPath, { force: true });
    console.log('No Auth users were created; no database cleanup was required.');
    return;
  }

  let academy = null, family = null;
  let students = [], batches = [], sessions = [], children = [], links = [], requests = [];
  let attendanceRows = [], enrolments = [], feeInvoices = [], feePayments = [], feeReversals = [];
  let assistantRows = [], assistantInvites = [];
  let cleanupRpc = 'NOT RUN', residualRows = 'NOT RUN', sessionRevocation = 'NOT RUN', authCleanup = 'NOT RUN';
  let failure = '';
  try {
    if (coach) {
      const found = await rows('academies', {
        owner_id: 'eq.' + coach.id,
        name: 'like.QA-' + runId + '*',
        select: 'id,name,owner_id'
      });
      if (found.length > 1) throw new Error('More than one run-prefixed academy belongs to this QA Coach; refusing broad cleanup.');
      academy = found[0] || null;
      if (academy && (academy.owner_id !== coach.id || !String(academy.name).startsWith('QA-' + runId + '-'))) {
        throw new Error('Academy ownership/name guard failed; refusing cleanup.');
      }
    }
    if (parent) {
      const found = await rows('parent_families', {
        owner_id: 'eq.' + parent.id,
        name: 'like.QA-' + runId + '*',
        select: 'id,name,owner_id'
      });
      if (found.length > 1) throw new Error('More than one run-prefixed family belongs to this QA Parent; refusing broad cleanup.');
      family = found[0] || null;
      if (family && (family.owner_id !== parent.id || !String(family.name).startsWith('QA-' + runId + '-'))) {
        throw new Error('Family ownership/name guard failed; refusing cleanup.');
      }
    }
    if (academy) {
      const id = academy.id;
      [students, batches, sessions, links, requests, attendanceRows, enrolments, feeInvoices, feePayments, feeReversals] = await Promise.all([
        rows('students', { academy_id: 'eq.' + id, select: 'id,name' }),
        rows('batches', { academy_id: 'eq.' + id, select: 'id,name,monthly_fee_paise' }),
        rows('class_sessions', { academy_id: 'eq.' + id, select: 'id' }),
        rows('parent_coach_links', { academy_id: 'eq.' + id, select: 'id' }),
        rows('parent_connection_requests', { academy_id: 'eq.' + id, select: 'id' }),
        rows('attendance', { academy_id: 'eq.' + id, select: 'session_id,student_id,status' }),
        rows('enrolments', { academy_id: 'eq.' + id, select: 'id,student_id,batch_id' }),
        rows('fee_invoices', { academy_id: 'eq.' + id, select: 'id,enrolment_id,student_name,amount_paise' }),
        rows('fee_payments', { academy_id: 'eq.' + id, select: 'id,invoice_id,amount_paise' }),
        rows('fee_payment_reversals', { academy_id: 'eq.' + id, select: 'payment_id' })
      ]);
      if (staff) {
        [assistantRows, assistantInvites] = await Promise.all([
          rows('academy_assistants', { academy_id: 'eq.' + id, user_id: 'eq.' + staff.id, select: 'id,user_id' }),
          rows('academy_assistant_invites', { academy_id: 'eq.' + id, select: 'id' })
        ]);
      }
    }
    if (family) children = await rows('family_children', { family_id: 'eq.' + family.id, select: 'id,name' });

    // First delete all app rows using the service-role-only, run-scoped RPC.
    const result = await restRequest('/rpc/qa_cleanup_parent_plus_run', 'POST', {
      p_academy: academy?.id || null,
      p_family: family?.id || null,
      p_coach: coach?.id || null,
      p_parent: parent?.id || null,
      p_staff: staff?.id || null
    });
    if (!result?.ok) throw new Error('The DEV run-owned cleanup RPC did not confirm success.');
    cleanupRpc = 'PASS';

    // Verify relational absence while Auth identities still exist. If any check fails,
    // keep the accounts for diagnosis; never delete Auth before data cleanup is proven.
    const checks = [];
    const addCheck = (table, column, value, select) => {
      if (value) checks.push([table, { [column]: 'eq.' + value, select: select || column }]);
    };
    const addMany = (table, column, values, select) => {
      if (values && values.length) checks.push([table, { [column]: 'in.(' + values.join(',') + ')', select: select || column }]);
    };
    if (academy) {
      addCheck('academies', 'id', academy.id, 'id');
      const academyTables = [
        'academy_assistant_batches','academy_assistant_invite_batches','academy_assistant_invites','academy_assistant_log',
        'academy_assistants','academy_holidays','account_closure_requests','account_requests','attendance','attendance_history',
        'batches','batch_announcements','batch_teaching_paths','batch_venue_notes','broadcast_log','class_media','class_reschedules',
        'class_sessions','coach_followups','coach_media_consent_events','coach_media_consents','coach_photos','enrolment_pauses',
        'enrolments','fee_invoice_balances','fee_invoices','fee_payment_reversals','fee_payments','feedback_reactions',
        'makeup_offers','observation_recipients','observation_versions','observations','parent_feedback_handoffs',
        'parent_signals','student_contacts','student_safety_cards','student_safety_notes','students','support_cases','trial_requests',
        'family_messages'
      ];
      for (const table of academyTables) addCheck(table, 'academy_id', academy.id, 'academy_id');
      addCheck('parent_coach_links', 'academy_id', academy.id, 'id');
      addCheck('parent_connection_requests', 'academy_id', academy.id, 'id');
    }
    if (family) {
      addCheck('parent_families', 'id', family.id, 'id');
      for (const table of ['family_children','family_events','family_moments','family_todos']) addCheck(table, 'family_id', family.id, 'family_id');
      addCheck('parent_coach_links', 'family_id', family.id, 'id');
      addCheck('parent_connection_requests', 'family_id', family.id, 'id');
    }
    const userIds = accounts.map(([, account]) => account.id);
    addMany('profiles', 'id', userIds, 'id');
    addMany('push_subscriptions', 'user_id', userIds, 'user_id');
    addMany('coach_pages', 'user_id', userIds, 'user_id');
    addMany('provider_profiles', 'user_id', userIds, 'user_id');
    addMany('provider_listings', 'user_id', userIds, 'user_id');
    addMany('provider_documents', 'user_id', userIds, 'user_id');
    addMany('provider_decisions', 'user_id', userIds, 'user_id');
    addMany('push_sends', 'batch_id', batches.map(item => item.id), 'batch_id');
    addMany('family_thread_reads', 'link_id', links.map(item => item.id), 'link_id');
    addMany('family_thread_states', 'link_id', links.map(item => item.id), 'link_id');
    addMany('family_thread_reports', 'link_id', links.map(item => item.id), 'link_id');
    for (const [table, filter] of checks) {
      const remaining = await rows(table, filter);
      if (remaining.length) throw new Error('Run-owned residual rows remain in ' + table + ' (' + remaining.length + ').');
    }
    residualRows = 'PASS';

    // Revoke every browser session before deleting its Auth identity. Refresh tokens
    // must fail after global logout; if they remain valid, retain the account for recovery.
    const sessionManifest = await fs.readFile(sessionPath, 'utf8').then(JSON.parse).catch(() => ({ started_roles: [], sessions: {} }));
    const capturedAuthSessions = sessionManifest.sessions || {};
    const startedRoles = sessionManifest.started_roles || [];
    const revokedRoles = [];
    for (const role of startedRoles) {
      if (!capturedAuthSessions[role]?.access_token || !capturedAuthSessions[role]?.refresh_token) {
        throw new Error('Session evidence is incomplete for role ' + role + '; retaining all run-owned Auth identities for recovery.');
      }
    }
    for (const role of startedRoles) {
      await revokeSession(capturedAuthSessions[role]);
      revokedRoles.push(role);
    }
    sessionRevocation = revokedRoles.length ? 'PASS: ' + revokedRoles.join(', ') : 'NOT REQUIRED: no browser sessions were captured';

    // Auth deletion is a separate final step and is attempted only after relational
    // cleanup and session revocation have both been verified.
    for (const [role, account] of accounts) {
      const deletion = await fetch(baseUrl + '/auth/v1/admin/users/' + encodeURIComponent(account.id), {
        method: 'DELETE', redirect: 'error', headers: { apikey: key }, signal: AbortSignal.timeout(20000)
      });
      if (!deletion.ok && deletion.status !== 404) throw new Error('Could not delete run-owned ' + role + ' Auth user (HTTP ' + deletion.status + ').');
      const check = await fetch(baseUrl + '/auth/v1/admin/users/' + encodeURIComponent(account.id), {
        method: 'GET', redirect: 'error', headers: { apikey: key }, signal: AbortSignal.timeout(20000)
      });
      if (check.status !== 404) throw new Error('Run-owned ' + role + ' Auth user still exists after deletion.');
    }
    authCleanup = 'PASS';

  } catch (error) {
    failure = error instanceof Error ? error.message : 'Unknown cleanup failure';
  }

  const coachExtras = {
    academyName: academy?.name || '',
    academyId: academy?.id || '',
    familyId: '',
    childName: students.map(item => item.name).join('; ')
  };
  const parentExtras = {
    academyName: academy?.name || '',
    academyId: academy?.id || '',
    familyId: family?.id || '',
    childName: children.map(item => item.name).join('; ')
  };
  const staffExtras = { academyName: academy?.name || '', academyId: academy?.id || '', familyId: '', childName: 'N/A' };
  const fixtureCleanupStatus = failure ? 'CLEANUP NEEDS ATTENTION' : 'DELETED + VERIFIED';
  const fixtureEntityRow = (entityType, entityId, createdBy, consumedBy, notes = '') => ({
    role: 'QA data fixture', email: '', display_name: entityType,
    academy: academy?.name || '', child: '',
    account_status: 'NOT APPLICABLE', credential_status: 'NOT APPLICABLE',
    cleanup_status: entityId ? fixtureCleanupStatus : 'NOT CREATED',
    auth_user_id: '', academy_id: academy?.id || '', family_id: family?.id || '',
    entity_type: entityType, entity_id: entityId || '',
    created_by_scenario: createdBy, consumed_by_scenarios: consumedBy, notes
  });
  const fixtureRows = [
    fixtureRow('Coach', coach, coachExtras, fixtureCleanupStatus),
    fixtureRow('Parent', parent, parentExtras, fixtureCleanupStatus),
    fixtureRow('Staff', staff, staffExtras, fixtureCleanupStatus),
    fixtureEntityRow('Academy', academy?.id, 'core-academy-onboarding-X-002', 'core-roster-X-002; core-classes-attendance-X-002; core-parent-identity-X-001; core-fees-X-002', 'Created through Coach onboarding; Asia/Kolkata; INR'),
    ...batches.map(item => fixtureEntityRow('Batch', item.id, 'core-roster-X-002', 'core-classes-attendance-X-002; core-fees-X-002', item.name + '; monthly fee paise=' + (item.monthly_fee_paise ?? 'unknown'))),
    ...students.map(item => fixtureEntityRow('Student / Child', item.id, 'core-roster-X-002', 'core-classes-attendance-X-002; core-parent-identity-X-001; core-fees-X-002', item.name)),
    ...enrolments.map(item => fixtureEntityRow('Enrollment', item.id, 'core-roster-X-002', 'core-classes-attendance-X-002; core-fees-X-002', 'student=' + item.student_id + '; batch=' + item.batch_id)),
    ...sessions.map(item => fixtureEntityRow('Class session', item.id, 'core-classes-attendance-X-002', 'core-classes-attendance-X-002; staff-assistant-invite-X-001')),
    ...attendanceRows.map(item => fixtureEntityRow('Attendance', item.session_id + ':' + item.student_id, 'core-classes-attendance-X-002', 'core-parent-workspace-X-002; staff-assistant-invite-X-001', 'student=' + item.student_id + '; class=' + item.session_id + '; status=' + item.status)),
    ...children.map(item => fixtureEntityRow('Parent family child', item.id, 'core-parent-workspace-X-002', 'core-parent-identity-X-001; core-parent-identity-X-002', item.name)),
    ...(family ? [fixtureEntityRow('Parent family', family.id, 'core-parent-workspace-X-002', 'core-parent-identity-X-001; core-parent-identity-X-002', family.name)] : []),
    ...links.map(item => fixtureEntityRow('Parent coach link', item.id, 'core-parent-identity-X-002', 'core-parent-workspace-X-002')),
    ...requests.map(item => fixtureEntityRow('Parent connection request', item.id, 'core-parent-identity-X-001', 'core-parent-identity-X-002')),
    ...feeInvoices.map(item => fixtureEntityRow('Fee invoice', item.id, 'core-fees-X-002', 'core-fees-X-002', 'enrolment=' + item.enrolment_id + '; student=' + item.student_name + '; amount paise=' + item.amount_paise)),
    ...feePayments.map(item => fixtureEntityRow('Synthetic manual fee payment', item.id, 'core-fees-X-002', 'core-fees-X-002 reversal', 'invoice=' + item.invoice_id + '; amount paise=' + item.amount_paise)),
    ...feeReversals.map(item => fixtureEntityRow('Synthetic fee payment reversal', item.payment_id, 'core-fees-X-002', 'core-fees-X-002 audit history', 'payment=' + item.payment_id)),
    ...assistantRows.map(item => fixtureEntityRow('Staff academy assignment', item.id, 'staff-assistant-invite-X-001', 'staff-assistant-invite-X-001', 'staff user=' + item.user_id)),
    ...assistantInvites.map(item => fixtureEntityRow('Staff invite', item.id, 'staff-assistant-invite-X-001', 'staff-assistant-invite-X-001 redemption'))
  ];
  const summary = {
    run_id: runId,
    project_id: projectId,
    fictional_email_domain: domain,
    account_provisioning: 'Run-scoped fictional Coach, Parent and Staff accounts were created directly in parentplus-dev with email_confirm=true through the Supabase Admin API. No email was sent. Passwords and session tokens were temporary and are not included in this report.',
    data_mutation: failure
      ? 'Fictional run-owned DEV records were created. Cleanup did not fully verify; do not reuse these fixtures until the failure is resolved. No unrelated records were targeted.'
      : 'Fictional run-owned DEV records were created through the application and removed through the restricted cleanup RPC. No unrelated records were targeted.',
    account_count: accounts.length,
    cleanup_rpc: cleanupRpc,
    residual_row_verification: residualRows,
    session_revocation: sessionRevocation,
    auth_user_cleanup: authCleanup,
    cleanup_status: failure ? 'FAIL' : 'PASS',
    cleanup_error: failure,
    fixture_ids: {
      coach_user_id: coach?.id || null,
      parent_user_id: parent?.id || null,
      staff_user_id: staff?.id || null,
      academy_id: academy?.id || null,
      student_ids: students.map(item => item.id),
      batch_ids: batches.map(item => item.id),
      class_session_ids: sessions.map(item => item.id),
      attendance_ids: attendanceRows.map(item => item.session_id + ':' + item.student_id),
      enrolment_ids: enrolments.map(item => item.id),
      fee_invoice_ids: feeInvoices.map(item => item.id),
      fee_payment_ids: feePayments.map(item => item.id),
      fee_payment_reversal_ids: feeReversals.map(item => item.payment_id),
      family_id: family?.id || null,
      parent_child_ids: children.map(item => item.id),
      parent_link_ids: links.map(item => item.id),
      parent_request_ids: requests.map(item => item.id),
      assistant_ids: assistantRows.map(item => item.id),
      assistant_invite_ids: assistantInvites.map(item => item.id)
    },
    fixture_rows: fixtureRows
  };
  await writeSummary(summary);
  if (!failure) {
    await fs.rm(manifestPath, { force: true });
    await fs.rm(sessionPath, { force: true });
    console.log('PASS: run-owned relational rows were verified absent before session revocation and Auth-user deletion.');
  } else {
    console.error('FAIL: QA cleanup did not complete: ' + failure);
    throw new Error('QA cleanup failed. Run-owned fixture IDs are preserved in the sanitized summary; credentials remain only on the ephemeral runner.');
  }
}

if (mode === 'provision') await provision();
else if (mode === 'cleanup') await cleanup();
else throw new Error('Usage: node scripts/qa-hosted-write-journeys.mjs <provision|cleanup>');
