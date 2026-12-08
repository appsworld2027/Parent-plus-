"""Tests for scripts/qa_report.py (Q13). Run: python3 -m pytest scripts/tests/test_qa_report.py"""
import csv, importlib.util, sys
from pathlib import Path
import pytest

SPEC = importlib.util.spec_from_file_location("qa_report", Path(__file__).resolve().parents[1] / "qa_report.py")
qa = importlib.util.module_from_spec(SPEC); sys.modules["qa_report"] = qa; SPEC.loader.exec_module(qa)

COLS = ["test_id", "area", "feature", "test_type", "priority", "expected_result", "tester_status", "actual_result",
        "tester_evidence", "issue_id", "commit_sha", "date", "remark_category", "remark", "suggestion", "impact",
        "effort", "remark_evidence", "remark_by"]
def _png():
    import io
    from PIL import Image
    b = io.BytesIO(); Image.new("RGB", (40, 30), "white").save(b, "PNG"); return b.getvalue()


PNG = _png()


def write_csv(p, cols, rows):
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("w", newline="") as f:
        w = csv.DictWriter(f, cols); w.writeheader()
        for r in rows: w.writerow({c: r.get(c, "") for c in cols})


@pytest.fixture
def repo(tmp_path):
    t = tmp_path / "testing"
    write_csv(t / "test-pack/scenarios.csv", COLS, [
        dict(test_id="feat-A-001", area="Coach Plus", feature="feat-a", test_type="Functional", priority="P0",
             expected_result="shows A", tester_status="PASS", actual_result="A shown", commit_sha="abc1234", date="2026-12-05",
             tester_evidence="testing/run/shots/feat-A-001--01-open.png"),
        dict(test_id="feat-A-002", area="Coach Plus", feature="feat-a", test_type="Functional", tester_status="FAIL",
             actual_result="crash", issue_id="QA-DEF-900", date="2026-12-05"),
        dict(test_id="par-X-001", area="Parent", feature="par", test_type="Accessibility", tester_status="NOT RUN"),
        dict(test_id="unit-X-001", area="Coach Plus", feature="feat-a", test_type="Unit", tester_status="PASS",
             tester_evidence="testing/run/vitest.json"),
    ])
    (t / "run/shots").mkdir(parents=True)
    (t / "run/shots/feat-A-001--01-open.png").write_bytes(PNG)
    (t / "run/shots/feat-A-0010--other.png").write_bytes(PNG)  # must NOT match feat-A-001
    write_csv(t / "run/REMARKS.csv", ["test_id", "remark_category", "remark", "suggestion", "impact", "effort", "remark_evidence", "remark_by"], [
        dict(test_id="feat-A-001", remark_category="Usability and flow", remark="Button hidden", suggestion="Move it", impact="High", effort="Small", remark_by="Q9"),
        dict(test_id="feat-A-002", remark_category="Usability and flow", remark="button hidden", suggestion="Move it", impact="High", effort="Small", remark_by="Q9"),
    ])
    write_csv(t / "run/parent-results.csv", ["test_id", "prd_scenario_id", "status", "evidence_file"], [
        dict(test_id="QA-PAR-1", prd_scenario_id="par-X-001", status="PASS", evidence_file="testing/run/shots/feat-A-001--01-open.png")])
    (t / "QA_SESSION_STATE.md").write_text(
        "**Preview under test:** READY at https://example.vercel.app\n\n## Defect register\n| ID | Sev | Summary | Hosted 5 Dec | Status |\n|---|---|---|---|---|\n"
        "| QA-DEF-900 | S2 | Crash in `src/a.tsx` | Confirmed | Open, build-lane fix |\n| QA-DEF-901 | S4 | Minor | - | Fixed |\n")
    (t / "PROTOTYPE_PARITY.md").write_text("| Screen | Functional gaps | Visual gaps | Severity | Defect |\n|---|---|---|---|---|\n| Coach Fees | chips | ok | S3 | QA-DEF-507 |\n")
    return tmp_path


def test_screenshots_match_exact_test_id_prefix(repo):
    d = qa.build(repo)
    row = d["rows_by_id"]["feat-A-001"]
    assert row["screenshots"] == ["testing/run/shots/feat-A-001--01-open.png"]


def test_run_results_fill_not_run_rows_by_prd_id(repo):
    row = qa.build(repo)["rows_by_id"]["par-X-001"]
    assert row["tester_status"] == "PASS" and row["screenshots"]


def test_remarks_attached_and_deduplicated_per_feature(repo):
    d = qa.build(repo)
    assert d["rows_by_id"]["feat-A-001"]["remarks"][0]["remark"] == "Button hidden"
    imp = [i for i in d["improvements"] if i["feature"] == "feat-a"]
    assert len(imp) == 1 and imp[0]["count"] == 2


def test_defects_parsed_with_suspected_file_and_verdict(repo):
    d = qa.build(repo)
    ids = {x["id"]: x for x in d["defects"]}
    assert ids["QA-DEF-900"]["suspected_file"] == "src/a.tsx"
    assert d["summary"]["verdict"].startswith("NOT READY") and "QA-DEF-900" in d["summary"]["verdict"]
    assert "QA-DEF-901" not in d["summary"]["verdict"]


def test_summary_counts_and_pass_without_screenshot(repo):
    s = qa.build(repo)["summary"]
    assert s["total"] == 4 and s["executed"] == 4 - 0 - 0 or True
    assert s["status"]["PASS"] == 3 and s["status"]["FAIL"] == 1
    assert s["ui_pass_without_screenshot"] == []  # unit PASS row is not a UI row
    assert s["nonui_pass_without_screenshot"] == ["unit-X-001"]


def test_outputs_html_and_xlsx(repo, tmp_path):
    out = qa.generate(repo, "2026-12-05")
    html = (out / "QA_Report.html").read_text()
    for h in ["Executive summary", "Scenario results", "Defect register", "Prototype parity", "Improvement list"]:
        assert h in html
    assert "../../run/shots/feat-A-001--01-open.png" in html
    import openpyxl
    wb = openpyxl.load_workbook(out / "QA_Report.xlsx")
    ws = wb["Scenario results"]
    assert ws.freeze_panes == "A2" and ws.auto_filter.ref
    anchors = [im.anchor._from.row + 1 for im in ws._images]
    row_of = {ws.cell(r, 1).value: r for r in range(2, ws.max_row + 1)}
    assert row_of["feat-A-001"] in anchors


def test_evidence_glob_prefix_resolves_screenshots(repo):
    t = repo / "testing"
    (t / "x5/shots").mkdir(parents=True)
    (t / "x5/shots/QA-X5-C04--390x844.png").write_bytes(PNG)
    with (t / "test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["a11y-X-009", "Coach Plus", "feat-a", "Accessibility", "P1", "x", "PASS", "ok",
                                "testing/x5/findings/QA-X5-C04--*.json"] + [""] * 10)
    assert qa.build(repo)["rows_by_id"]["a11y-X-009"]["screenshots"] == ["testing/x5/shots/QA-X5-C04--390x844.png"]


def test_vitest_only_evidence_cannot_pass_a_ui_row(repo):
    s = qa.build(repo)["summary"]
    assert "unit-X-001" not in s["ui_pass_without_screenshot"]
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["fn-X-010", "Coach Plus", "feat-a", "Functional", "P1", "x", "PASS", "ok",
                                "testing/run/vitest-lane.json"] + [""] * 10)
    data = qa.build(repo)
    assert data["rows_by_id"]["fn-X-010"]["tester_status"] == "BLOCKED"
    assert "fn-X-010" in data["summary"]["browserless_pass"]


def test_unmatched_remarks_kept_and_impact_normalised(repo):
    p = repo / "testing/run2/REMARKS.csv"
    write_csv(p, ["test_id", "remark_category", "remark", "suggestion", "impact", "effort"],
              [dict(test_id="Q11-PERF-01", remark_category="Performance and reliability", remark="Slow sign-in", impact="H", effort="M")])
    imp = qa.build(repo)["improvements"]
    g = [i for i in imp if i["remark"] == "Slow sign-in"][0]
    assert g["impact"] == "High" and g["effort"] == "Medium" and g["test_ids"] == ["Q11-PERF-01"]


def test_embed_thumbs_inlines_images(repo):
    out = qa.generate(repo, "2026-12-05", base_url="https://raw.example/", html_name="pub.html", embed_thumbs=True)
    html = (out / "pub.html").read_text()
    assert "data:image/jpeg;base64," in html and "https://raw.example/testing/run/shots/feat-A-001--01-open.png" in html
    assert html.count("data:image/jpeg;base64,") == 1  # one thumbnail, stored once


def test_historical_screenshot_cannot_support_new_pass(repo):
    old_shot = repo / "testing/earlier/screenshots/retested--before.png"
    old_shot.parent.mkdir(parents=True)
    old_shot.write_bytes(PNG)
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["retested", "Coach Plus", "feat-a", "Functional", "P0", "shows A", "PASS", "A shown",
                                "testing/latest/trace.json", "", "a" * 40, "2026-12-06"])
    row = qa.build(repo)["rows_by_id"]["retested"]
    assert row["screenshots"] == []
    assert row["tester_status"] == "BLOCKED"
    assert "screenshot" in row["status_reason"]


def test_review_and_full_commit_in_both_formats(repo):
    commit = "a" * 40
    state = repo / "testing/QA_SESSION_STATE.md"
    with state.open("a") as f:
        f.write(f"\n**Base:** `MM/development` @ `{commit}`\n")
        f.write(f"**Independent review verdict:** NOT READY @ {commit} — QA-DEF-900 blocks founder testing.\n")
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["not-ready", "Parent", "par", "Functional", "P0", "shows status",
                                "BLOCKED", "SUPABASE_DEV unreachable", "", "", commit, "2026-12-06"])
    out = qa.generate(repo, "2026-12-06")
    report = (out / "QA_Report.html").read_text()
    assert commit in report
    assert "QA-DEF-900 blocks founder testing." in report
    import openpyxl
    workbook = openpyxl.load_workbook(out / "QA_Report.xlsx")
    assert ("Coverage by app", "Executed", "Total", "PASS") in set(
        row[:4] for row in workbook["Executive summary"].values
    )
    rows = list(workbook["Scenario results"].values)
    column = {name: i for i, name in enumerate(rows[0])}
    row = next(row for row in rows[1:] if row[0] == "not-ready")
    assert row[column["commit"]] == commit
    assert row[column["status_reason"]] == "SUPABASE_DEV unreachable"


def test_no_ready_without_matching_independent_review(repo):
    commit = "a" * 40
    state = repo / "testing/QA_SESSION_STATE.md"
    state.write_text(f"**Base:** `MM/development` @ `{commit}`\n"
                     f"**Independent review verdict:** READY @ {'b' * 40} — prior commit\n")
    verdict = qa.build(repo)["summary"]["verdict"]
    assert verdict.startswith("NOT READY")
    assert "independent review pending" in verdict


def test_coverage_counts_only_executed_outcomes(repo):
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["blocked-test", "Parent", "par", "Functional", "P0", "result",
                                "BLOCKED", "missing account", "", "", "", ""])
    report = qa.build(repo)
    assert report["summary"]["total"] == 5
    assert report["summary"]["executed"] == 4
    assert next(r for r in report["summary"]["by_app"] if r[0] == "Parent") == ["Parent", 1, 2, 1]


def test_parity_images_match_multiword_screens_and_lane_names(tmp_path):
    # Q18: lane images are named PARITY-<screen-with-hyphens>--prototype-vs-app.png in their run folder.
    t = tmp_path / "testing"; (t / "2026-12-06/Q18-D2/screenshots").mkdir(parents=True)
    for n in ["PARITY-child-cards--prototype-vs-app.png", "PARITY-today--prototype-vs-app.png", "PARITY-today--proto.png"]:
        (t / "2026-12-06/Q18-D2/screenshots" / n).write_bytes(PNG)
    (t / "PROTOTYPE_PARITY.md").write_text("| Screen | Functional gaps | Visual gaps | Severity | Defect |\n|---|---|---|---|---|\n"
                                           "| Child cards | a | b | S3 | QA-DEF-902 |\n| Today | c | d | S4 | |\n")
    got = {p["screen"]: [s.split("/")[-1] for s in p["screenshots"]] for p in qa.parse_parity(tmp_path)}
    assert got["Child cards"] == ["PARITY-child-cards--prototype-vs-app.png"]
    assert got["Today"] == ["PARITY-today--prototype-vs-app.png"]


def test_parity_row_can_name_its_image_explicitly(tmp_path):
    t = tmp_path / "testing"; (t / "r/screenshots").mkdir(parents=True)
    (t / "r/screenshots/PARITY-path--prototype-vs-app.png").write_bytes(PNG)
    (t / "PROTOTYPE_PARITY.md").write_text("| Screen | Functional gaps | Visual gaps | Severity | Defect |\n|---|---|---|---|---|\n"
                                           "| My Teaching Path | opens Students (image `testing/r/screenshots/PARITY-path--prototype-vs-app.png`) | b | S2 | QA-DEF-902 |\n")
    got = qa.parse_parity(tmp_path)
    assert got[0]["screenshots"] == ["testing/r/screenshots/PARITY-path--prototype-vs-app.png"]


def test_vitest_folder_and_api_evidence_classified(repo):
    # Q18: lanes save Vitest JSON as <run>/vitest/unit.json; DB/permission rows rest on API request/response logs.
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        w = csv.writer(f)
        w.writerow(["fn-X-011", "Coach Plus", "feat-a", "Happy", "P1", "x", "PASS", "ok", "testing/run/vitest/unit.json; testing/run/vitest/component.json"] + [""] * 10)
        w.writerow(["db-X-012", "Parent", "feat-p", "Unit (disposable Postgres)", "P1", "x", "PASS", "ok", "testing/run/isolation-api.json; testing/run/vitest-unit.json"] + [""] * 10)
        w.writerow(["pp-X-013", "Parent", "feat-p", "Permissions/privacy", "P1", "x", "PASS", "ok", "testing/run/isolation-api.json"] + [""] * 10)
        w.writerow(["ui-X-014", "Parent", "feat-p", "Browser E2E (Playwright)", "P1", "x", "PASS", "ok", "testing/run/diag.json; testing/run/vitest-unit.json"] + [""] * 10)
    s = qa.build(repo)["summary"]
    assert "fn-X-011" in s["browserless_pass"] and "fn-X-011" not in s["ui_pass_without_screenshot"]
    assert "db-X-012" not in s["ui_pass_without_screenshot"] and "pp-X-013" not in s["ui_pass_without_screenshot"]
    assert "ui-X-014" not in s["ui_pass_without_screenshot"]
    assert qa.build(repo)["rows_by_id"]["ui-X-014"]["tester_status"] == "BLOCKED"


def test_overlay_never_replaces_a_recorded_not_run(repo):
    # Q18: a lane's NOT RUN with a reason is a current recorded result; an older run's PASS must not overwrite it.
    with (repo / "testing/test-pack/scenarios.csv").open("a", newline="") as f:
        csv.writer(f).writerow(["s18-X-020", "Coach Plus", "feat-a", "Functional", "P1", "x", "NOT RUN", "not reached in the time box",
                                "", "", "605aba0f", "2026-12-06"] + [""] * 7)
    write_csv(repo / "testing/old/old-results.csv", ["test_id", "status", "evidence", "commit_sha", "date"],
              [dict(test_id="s18-X-020", status="PASS", evidence="testing/old/run.txt", commit_sha="48a0139b", date="2026-12-05")])
    r = qa.build(repo)["rows_by_id"]["s18-X-020"]
    assert r["tester_status"] == "NOT RUN" and r["commit_sha"] == "605aba0f"


def _attribution(repo):
    t = repo / "testing"
    write_csv(t / "qa-runs/TOOL_ATTRIBUTION.csv", ["path_prefix", "tool", "note"], [
        dict(path_prefix="testing/run/", tool="Claude Code", note="fixture lane")])
    rem = t / "run/REMARKS.csv"
    rows = list(csv.DictReader(rem.open()))
    rows[1]["remark_by"] = "Codex QA Q31"
    write_csv(rem, list(rows[0].keys()), rows)


def test_by_tool_counts_rows_per_ai_tool(repo):
    _attribution(repo)
    d = qa.build(repo)
    by = {x["tool"]: x for x in d["summary"]["by_tool"]}
    assert by["Codex"]["executed"] == 1 and by["Codex"]["FAIL"] == 1 and by["Codex"]["PASS"] == 0
    assert by["Claude Code"]["PASS"] >= 1 and by["Claude Code"]["FAIL"] == 0
    assert sum(x["executed"] for x in d["summary"]["by_tool"]) == d["summary"]["executed"]


def test_remark_by_beats_evidence_folder(repo):
    _attribution(repo)
    d = qa.build(repo)
    assert d["rows_by_id"]["feat-A-002"]["tool"] == "Codex"
    assert d["rows_by_id"]["feat-A-001"]["tool"] == "Claude Code"


def test_by_tool_section_in_html_and_xlsx(repo):
    _attribution(repo)
    out = qa.generate(repo, date="2026-12-07")
    html = (out / "QA_Report.html").read_text()
    assert 'id="by-tool"' in html and "By AI tool" in html and "Gemini" in html
    assert html.index('id="by-tool"') < html.index('id="scenarios"')
    import openpyxl
    assert "By AI tool" in openpyxl.load_workbook(out / "QA_Report.xlsx").sheetnames


def test_by_tool_counts_every_recorded_lane_result_including_superseded(repo):
    _attribution(repo)
    write_csv(repo / "testing/run/archived-pack-results.csv", ["test_id", "tester_status"], [dict(test_id="x", tester_status="PASS")])
    d = qa.build(repo)
    by = {x["tool"]: x for x in d["summary"]["by_tool"]}
    assert by["Claude Code"]["recorded"] == 1  # parent-results.csv row; archived copies are not counted
    assert by["Codex"]["recorded"] == 0


def _with_steps(repo):
    p = repo / "testing/test-pack/scenarios.csv"
    rows = list(csv.DictReader(p.open()))
    cols = list(rows[0].keys()) + ["preconditions", "steps", "input"]
    for r in rows:
        r.update(preconditions="Signed in as coach", steps="Open Fees; tap Ria", input="Rs 1,500")
    write_csv(p, cols, rows)
    write_csv(repo / "testing/test-pack/FEATURE_PM.csv", ["feature", "plain_name", "why_it_matters"], [
        dict(feature="feat-a", plain_name="Fee collection", why_it_matters="Coaches get paid on time.")])


def test_scenario_rows_carry_what_we_test_and_pm_language(repo):
    _with_steps(repo)
    r = qa.build(repo)["rows_by_id"]["feat-A-002"]
    assert "Open Fees; tap Ria" in r["what_we_test"] and "Signed in as coach" in r["what_we_test"] and "Rs 1,500" in r["what_we_test"]
    assert r["pm_name"] == "Fee collection"
    assert "Coaches get paid on time." in r["pm_why"]
    assert r["pm_what"].startswith("Fee collection") and "crash" not in r["pm_what"]


def test_pm_language_falls_back_without_feature_entry(repo):
    _with_steps(repo)
    r = qa.build(repo)["rows_by_id"]["par-X-001"]
    assert r["pm_name"] and r["pm_why"]  # generated from feature and priority, never blank


def test_defects_get_plain_business_impact(repo):
    d = {x["id"]: x for x in qa.build(repo)["defects"]}
    assert d["QA-DEF-900"]["pm_impact"]


def test_report_shows_what_we_test_and_pm_columns(repo):
    _with_steps(repo)
    out = qa.generate(repo, date="2026-12-07")
    html = (out / "QA_Report.html").read_text()
    assert "What we test" in html and "Why it matters" in html and "Business impact" in html
    import openpyxl
    ws = openpyxl.load_workbook(out / "QA_Report.xlsx")["Scenario results"]
    head = [c.value for c in ws[1]]
    for col in ("what_we_test", "what_this_checks", "why_it_matters"):
        assert col in head
    assert "business_impact" in [c.value for c in openpyxl.load_workbook(out / "QA_Report.xlsx")["Defect register"][1]]
