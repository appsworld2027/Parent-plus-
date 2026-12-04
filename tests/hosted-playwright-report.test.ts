import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { collectHostedPlaywrightResults } from "../scripts/hosted-playwright-report.mjs";

describe("hosted Playwright report evidence", () => {
  it("flattens nested specs and preserves sanitized failure details and attachment basenames", () => {
    const report = {
      suites: [{
        title: "e2e",
        suites: [{
          title: "fees",
          specs: [{
            file: "e2e/fees.spec.ts",
            title: "missing fees update is actionable",
            tests: [{
              projectName: "chromium",
              outcome: "unexpected",
              results: [{
                status: "timedOut",
                duration: 30000,
                error: { message: "Timeout for fictional@example.test token=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
                attachments: [
                  { name: "screenshot", path: "/home/runner/test-results/test-failed-1.png" },
                  { name: "trace", path: "/home/runner/test-results/trace.zip" }
                ]
              }]
            }]
          }]
        }]
      }]
    };

    const result = collectHostedPlaywrightResults(report);
    expect(result.counts).toEqual({ total: 1, pass: 0, fail: 1, flaky: 0, skipped: 0, notRun: 0 });
    expect(result.rows[0]).toMatchObject({
      file: "fees.spec.ts",
      suite: "e2e / fees",
      test_title: "missing fees update is actionable",
      project: "chromium",
      status: "FAIL",
      raw_status: "timedOut",
      duration_ms: 30000,
      retry_count: 0
    });
    expect(result.rows[0].error).toContain("[email]");
    expect(result.rows[0].error).toContain("[redacted-invite]");
    expect(result.rows[0].attachments).toBe("screenshot:test-failed-1.png; trace:trace.zip");
    expect(result.rows[0].attachments).not.toContain("/home/runner");
  });

  it("marks a recovered retry as flaky and keeps the earlier failure attachment", () => {
    const result = collectHostedPlaywrightResults({
      suites: [{
        specs: [{
          file: "e2e/roster.spec.ts",
          title: "roster can be filtered",
          tests: [{
            outcome: "flaky",
            results: [
              { status: "failed", duration: 1000, error: { message: "first attempt failed" }, attachments: [{ name: "trace", path: "/tmp/first.zip" }] },
              { status: "passed", duration: 1500, attachments: [{ name: "screenshot", path: "/tmp/final.png" }] }
            ]
          }]
        }]
      }]
    });
    expect(result.counts).toEqual({ total: 1, pass: 0, fail: 0, flaky: 1, skipped: 0, notRun: 0 });
    expect(result.rows[0].retry_count).toBe(1);
    expect(result.rows[0].duration_ms).toBe(2500);
    expect(result.rows[0].error).toBe("first attempt failed");
    expect(result.rows[0].attachments).toBe("trace:first.zip; screenshot:final.png");
  });

  it("counts skipped and not-run tests without promoting them to passes", () => {
    const result = collectHostedPlaywrightResults({
      suites: [{
        specs: [{
          file: "e2e/auth.spec.ts",
          title: "sign-in is covered",
          tests: [
            { outcome: "skipped", results: [{ status: "skipped", duration: 0 }] },
            { results: [] }
          ]
        }]
      }]
    });
    expect(result.counts).toEqual({ total: 2, pass: 0, fail: 0, flaky: 0, skipped: 1, notRun: 1 });
  });

  it("groups repeated failure messages for prioritization", () => {
    const make = (title: string) => ({
      file: "e2e/common.spec.ts",
      title,
      tests: [{ results: [{ status: "failed", duration: 100, error: { message: "locator timed out after 30000ms" } }] }]
    });
    const result = collectHostedPlaywrightResults({ suites: [{ specs: [make("one"), make("two")] }] });
    expect(result.errorGroups).toEqual([{ message: "locator timed out after 30000ms", count: 2 }]);
  });
});


  it("does not promote an unexpected pass to PASS when Playwright expected a failure", () => {
    const result = collectHostedPlaywrightResults({
      suites: [{
        specs: [{
          file: "e2e/negative.spec.ts",
          title: "invalid input is rejected",
          tests: [{
            outcome: "unexpected",
            results: [{ status: "passed", duration: 200 }]
          }]
        }]
      }]
    });
    expect(result.counts).toEqual({ total: 1, pass: 0, fail: 1, flaky: 0, skipped: 0, notRun: 0 });
    expect(result.rows[0].status).toBe("FAIL");
  });


  it("keeps the production QA report builder and parser syntactically valid", () => {
    execFileSync(process.execPath, ["--check", resolve(process.cwd(), "scripts/build-hosted-qa-report.mjs")]);
    execFileSync(process.execPath, ["--check", resolve(process.cwd(), "scripts/hosted-playwright-report.mjs")]);
  });
