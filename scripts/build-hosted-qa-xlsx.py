#!/usr/bin/env python3
"""Build a founder-readable Excel report from a dated hosted QA run."""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter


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
        ws.append([row.get(header, "") for header in headers])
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

    wb = Workbook()
    summary = wb.active
    summary.title = "Run Summary"
    summary.append(["Parent Plus Hosted QA Report", "Value"])
    summary_rows = [
        ("Run ID", metadata.get("run_id", "")),
        ("Completed IST", metadata.get("completed_at_ist", "")),
        ("Deployed URL", metadata.get("deployed_url", "")),
        ("Deployed commit", metadata.get("deployed_commit", "")),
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

    evidence = wb.create_sheet("Screenshot Index")
    evidence.append(["Screenshot", "Scenario ID", "Relative file"])
    screenshots = sorted((report_dir / "screenshots").glob("*.png")) if (report_dir / "screenshots").exists() else []
    for shot in screenshots:
        prefix = shot.name.split("--", 1)[0]
        evidence.append([shot.name, prefix, f"screenshots/{shot.name}"])
        cell = evidence.cell(evidence.max_row, 3)
        cell.hyperlink = f"screenshots/{shot.name}"
        cell.style = "Hyperlink"
    evidence.freeze_panes = "A2"
    evidence.auto_filter.ref = evidence.dimensions
    for cell in evidence[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="243B53")
    evidence.column_dimensions["A"].width = 62
    evidence.column_dimensions["B"].width = 30
    evidence.column_dimensions["C"].width = 70

    output = report_dir / "TEST-RESULTS.xlsx"
    wb.save(output)
    print(json.dumps({"output": str(output), "scenarios": len(scenarios), "workbooks": len(workbooks), "screenshots": len(screenshots)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
