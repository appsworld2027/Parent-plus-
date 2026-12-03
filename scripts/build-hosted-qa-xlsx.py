#!/usr/bin/env python3
"""Build a founder-readable Excel report from a dated hosted QA run."""
from __future__ import annotations

import argparse
import csv
import json
import re
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

 
# Playwright diagnostic messages can contain ANSI terminal colour escapes.
# Preserve raw CSV and JSON evidence; remove presentation-only escape sequences
# and XML-invalid control characters from the workbook display values.
ANSI_CSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
XML_INVALID_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")


def excel_text(value):
    if not isinstance(value, str):
        return value
    return XML_INVALID_CONTROL.sub("", ANSI_CSI.sub("", value))


def read_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    if not path.exists():
        return [], []
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


def add_table_sheet(wb: Workbook, name: str, headers: list[str], rows: list[dict[str, str]]) -> None:
    ws = wb.create_sheet(name)
    if not headers:
        ws.append(["No data available"])
        return
    ws.append(headers)
    for row in rows:
        ws.append([excel_text(row.get(header, "")) for header in headers])
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    for cell in ws[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="243B53")
        cell.alignment = Alignment(wrap_text=True, vertical="top")
    for column in ws.columns:
        letter = get_column_letter(column[0].column)
        values = [str(cell.value or "") for cell in column[:200]]
        width = min(max(max((len(value) for value in values), default=10) + 2, 12), 48)
        ws.column_dimensions[letter].width = width
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
    if "tester_status" in headers:
        status_col = headers.index("tester_status") + 1
        for row in range(2, ws.max_row + 1):
            cell = ws.cell(row, status_col)
            color = {"PASS": "D9EAD3", "FAIL": "F4CCCC", "BLOCKED": "FCE5CD", "NOT RUN": "E7E6E6"}.get(str(cell.value), "FFFFFF")
            cell.fill = PatternFill("solid", fgColor=color)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--report-dir", required=True)
    args = parser.parse_args()
    report_dir = Path(args.report_dir)
    metadata_path = report_dir / "RUN-METADATA.json"
    metadata = json.loads(metadata_path.read_text(encoding="utf-8")) if metadata_path.exists() else {}
    scenario_headers, scenarios = read_csv(report_dir / "SCENARIO-RESULTS.csv")
    workbook_headers, workbooks = read_csv(report_dir / "WORKBOOK-RECONCILIATION.csv")
    fixture_headers, fixtures = read_csv(report_dir / "FIXTURE-PLAN.csv")
    dependency_headers, dependencies = read_csv(report_dir / "FIXTURE-DEPENDENCY-CHAIN.csv")
    feature_headers, features = read_csv(report_dir / "FEATURE-COVERAGE.csv")
    suite_headers, suites = read_csv(report_dir / "SUITE-RECONCILIATION.csv")
    crosswalk_headers, crosswalk = read_csv(report_dir / "TEST-CROSSWALK.csv")
    duplicate_headers, duplicates = read_csv(report_dir / "DUPLICATE-COVERAGE.csv")
    feature_summary_path = report_dir / "FEATURE-COVERAGE.json"
    feature_summary = json.loads(feature_summary_path.read_text(encoding="utf-8")) if feature_summary_path.exists() else {}

    wb = Workbook()
    summary = wb.active
    summary.title = "Run Summary"
    summary.append(["Parent Plus Hosted QA Report", "Value"])
    summary_rows = [
        ("Run ID", metadata.get("run_id", "")),
        ("Completed IST", metadata.get("completed_at_ist", "")),
        ("Deployed URL", metadata.get("deployed_url", "")),
        ("Deployed commit", metadata.get("deployed_commit", "")),
        ("Vercel deployment ID", metadata.get("vercel_deployment_id", "")),
        ("QA request ID", metadata.get("qa_request_id", "")),
        ("Harness commit", metadata.get("harness_commit", "")),
        ("Backend", metadata.get("backend_target", "")),
        ("Browser", metadata.get("browser", "")),
        ("Canonical scenarios", metadata.get("canonical_scenario_count", "")),
        ("Features", metadata.get("feature_count", "")),
        ("Test-data rows", metadata.get("test_data_rows_available", "")),
        ("Executed browser tests", metadata.get("executed_playwright_tests", "")),
        ("Screenshots", metadata.get("screenshot_count", "")),
        ("Auth mutation requests", metadata.get("auth_mutation_requests", "")),
        ("Workbook files", metadata.get("workbook_count", "")),
        ("Workbook reconciliation issues", metadata.get("workbook_reconciliation_issues", "")),
        ("Account provisioning", metadata.get("account_provisioning", "")),
        ("Data mutation", metadata.get("data_mutation", "")),
        ("Fixture cleanup", metadata.get("fixture_cleanup_status", "")),
        ("Session revocation", metadata.get("session_revocation", "")),
        ("Auth user cleanup", metadata.get("auth_user_cleanup", "")),
        ("Features with mapped evidence", feature_summary.get("features_with_any_evidence", "")),
        ("Features with hosted UI evidence", feature_summary.get("features_with_hosted_ui_evidence", "")),
        ("Features with direct DEV/RLS evidence", feature_summary.get("features_with_dev_rls_evidence", "")),
    ]
    for key, value in summary_rows:
        summary.append([key, value])
    summary.append([])
    summary.append(["Scenario status", "Count"])
    for key, value in sorted((metadata.get("scenario_status_counts") or {}).items()):
        summary.append([key, value])
    summary.freeze_panes = "A2"
    summary.column_dimensions["A"].width = 34
    summary.column_dimensions["B"].width = 90
    for cell in summary[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="243B53")
    for row in summary.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")

    add_table_sheet(wb, "Scenario Results", scenario_headers, scenarios)
    add_table_sheet(wb, "Workbook Reconciliation", workbook_headers, workbooks)
    add_table_sheet(wb, "Fictional Fixture Plan", fixture_headers, fixtures)
    add_table_sheet(wb, "Fixture Dependency Chain", dependency_headers, dependencies)
    add_table_sheet(wb, "Feature Coverage", feature_headers, features)
    add_table_sheet(wb, "Suite Reconciliation", suite_headers, suites)
    add_table_sheet(wb, "Test Crosswalk", crosswalk_headers, crosswalk)
    add_table_sheet(wb, "Coverage Overlap", duplicate_headers, duplicates)

    evidence = wb.create_sheet("Screenshot Index")
    evidence.append(["Screenshot", "Evidence Type", "Scenario ID", "Feature", "Relative file"])
    screenshots = sorted((report_dir / "screenshots").glob("*.png")) if (report_dir / "screenshots").exists() else []
    for shot in screenshots:
        if shot.name.startswith("feature-") and shot.name.endswith("-hosted-playwright.png"):
            feature = shot.name[len("feature-"):-len("-hosted-playwright.png")]
            evidence_type, scenario_id = "Hosted Playwright feature sample", ""
        else:
            scenario_id = shot.name.split("--", 1)[0]
            feature = ""
            evidence_type = "Canonical scenario screenshot"
        evidence.append([shot.name, evidence_type, scenario_id, feature, f"screenshots/{shot.name}"])
        cell = evidence.cell(evidence.max_row, 5)
        cell.hyperlink = f"screenshots/{shot.name}"
        cell.style = "Hyperlink"
    evidence.freeze_panes = "A2"
    evidence.auto_filter.ref = evidence.dimensions
    for cell in evidence[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="243B53")
    evidence.column_dimensions["A"].width = 62
    evidence.column_dimensions["B"].width = 34
    evidence.column_dimensions["C"].width = 30
    evidence.column_dimensions["D"].width = 42
    evidence.column_dimensions["E"].width = 70

    output = report_dir / "TEST-RESULTS.xlsx"
    wb.save(output)
    print(json.dumps({"output": str(output), "scenarios": len(scenarios), "workbooks": len(workbooks), "screenshots": len(screenshots)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
