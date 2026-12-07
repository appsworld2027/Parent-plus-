import path from "node:path";

function safeMessage(value) {
  return String(value ?? "")
    .replace(/\u001b\[[0-9;]*m/g, "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/sb_(?:publishable|secret)_[A-Za-z0-9_-]+/g, "[redacted-key]")
    .replace(/\b[a-f0-9]{64}\b/gi, "[redacted-invite]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-session]")
    .replace(/([?&](?:code|token|access_token|refresh_token|sb_flow_id|assistant_invite)=)[^&\s]*/gi, "$1[redacted]")
    .slice(0, 1200);
}

function attachmentLabel(attachment) {
  const name = String(attachment?.name || "attachment");
  const file = attachment?.path ? path.basename(String(attachment.path).split("?")[0]) : "";
  return file ? name + ":" + file : name;
}

/**
 * Flatten Playwright JSON into a sanitized, auditable test register.
 * The latest retry determines the terminal result; earlier failed retries
 * are retained as FLAKY when a later retry passes.
 */
export function collectHostedPlaywrightResults(report = {}) {
  const rows = [];
  function visit(suites = [], parentTitle = "") {
    for (const suite of suites ?? []) {
      const suiteTitle = [parentTitle, suite.title].filter(Boolean).join(" / ");
      for (const spec of suite.specs ?? []) {
        for (const test of spec.tests ?? []) {
          const attempts = test.results ?? [];
          const latest = attempts.at(-1) ?? {};
          const rawStatus = String(latest.status || "notRun");
          const earlierFailure = attempts.slice(0, -1).some(item =>
            ["failed", "timedOut", "interrupted"].includes(String(item.status))
          );
          const outcome = String(test.outcome || "").toLowerCase();
          let status = "NOT RUN";
          if (rawStatus === "skipped" || outcome === "skipped") status = "SKIP";
          else if (outcome === "flaky" || (rawStatus === "passed" && earlierFailure)) status = "FLAKY";
          else if (outcome === "unexpected") status = "FAIL";
          else if (outcome === "expected") status = "PASS";
          else if (rawStatus === "passed") status = "PASS";
          else if (["failed", "timedOut", "interrupted"].includes(rawStatus)) status = "FAIL";

          const errorAttempt = [...attempts].reverse().find(item =>
            item?.error?.message || item?.errors?.[0]?.message
          );
          const error = safeMessage(errorAttempt?.error?.message || errorAttempt?.errors?.[0]?.message || "");
          const attachments = [...new Set(attempts.flatMap(item =>
            (item.attachments ?? []).map(attachmentLabel)
          ))];
          rows.push({
            file: path.basename(String(spec.file || suite.file || "unknown")),
            suite: suiteTitle,
            test_title: String(spec.title || test.title || "untitled"),
            project: String(test.projectName || spec.projectName || ""),
            status,
            raw_status: rawStatus,
            duration_ms: attempts.reduce((sum, item) => sum + Number(item.duration || 0), 0),
            retry_count: Math.max(0, attempts.length - 1),
            error,
            attachments: attachments.join("; ")
          });
        }
      }
      visit(suite.suites, suiteTitle);
    }
  }
  visit(report.suites ?? []);

  const counts = rows.reduce((result, row) => {
    result[row.status] = (result[row.status] || 0) + 1;
    return result;
  }, {});
  const failures = rows.filter(row => row.status === "FAIL" || row.status === "FLAKY");
  const groups = new Map();
  for (const row of failures) {
    const key = (row.error || "No error message recorded").split(/\r?\n/, 1)[0].slice(0, 180);
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  const errorGroups = [...groups.entries()]
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count || a.message.localeCompare(b.message));

  return {
    rows,
    counts: {
      total: rows.length,
      pass: counts.PASS || 0,
      fail: counts.FAIL || 0,
      flaky: counts.FLAKY || 0,
      skipped: counts.SKIP || 0,
      notRun: counts["NOT RUN"] || 0
    },
    errorGroups,
    playwrightStats: report.stats ?? null
  };
}
