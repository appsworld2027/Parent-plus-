// Explicit migration boundary for the disposable 14-migration core service profile.
export const SOURCE_MIGRATION_PATTERN = /^2026\d{8,10}_.+\.sql$/;
// Later product migrations remain outside this profile until their schema/test dependencies are reviewed.
export const CORE_LOCAL_MIGRATIONS = Object.freeze([
  "202611110001_coach_foundation.sql",
  "202611120002_roster_operations.sql",
  "202611120003_classes_attendance.sql",
  "202611120004_attendance_context.sql",
  "202611120005_observations.sql",
  "202611140006_fees.sql",
  "202611150007_coach_workflows.sql",
  "202611150008_private_photos.sql",
  "202611150009_roster_scan.sql",
  "202611150010_vision_monthly_limit.sql",
  "202611160011_reviewed_feedback_media.sql",
  "202611160012_parent_workspace.sql",
  "202611160013_parent_link_lifecycle.sql",
  "202611160014_verified_parent_connections.sql"
]);
export const EXCLUDED_LOCAL_MIGRATIONS = Object.freeze([
  "20261117090944_parent_attendance_read.sql",
  "202611270023_parent_quick_signals.sql",
  "202611280031_student_safety_notes.sql",
  "202611280032_feedback_reactions.sql",
  "202611280033_reactions_coach_counts.sql"
]);

export function selectLocalMigrations(sourceNames) {
  const actual = [...sourceNames].sort();
  const expected = [...CORE_LOCAL_MIGRATIONS, ...EXCLUDED_LOCAL_MIGRATIONS].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    const missing = expected.filter(name => !actual.includes(name));
    const unexpected = actual.filter(name => !expected.includes(name));
    throw new Error(
      'Review local Supabase migration boundary before extending the service stack. ' +
      `Missing: ${missing.join(', ') || 'none'}; unexpected: ${unexpected.join(', ') || 'none'}.`
    );
  }
  return [...CORE_LOCAL_MIGRATIONS];
}
