#!/usr/bin/env python3
"""Read-only reconciliation of feature Excel workbooks, source SCENARIOS.csv files and the master test pack.

Usage:
  python3 scripts/reconcile-test-workbooks.py --output-dir qa-results/workbook-reconciliation
  python3 scripts/reconcile-test-workbooks.py --strict

This script never edits the source workbooks or scenario files.
"""
from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

import openpyxl


def read_csv_ids(path: Path, id_column: str = "test_id") -> set[str]:
    if not path.exists():
        return set()
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames or id_column not in reader.fieldnames:
            raise ValueError(f"{path}: missing {id_column} column")
        return {str(row.get(id_column, "")).strip() for row in reader if str(row.get(id_column, "")).strip()}


def read_workbook(path: Path) -> tuple[set[str], list[str], str]:
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        if "Test Matrix" not in wb.sheetnames:
            return set(), [], "missing Test Matrix sheet"
        ws = wb["Test Matrix"]
        headers = [str(cell.value or "").strip().lower() for cell in next(ws.iter_rows(min_row=1, max_row=1))]
        try:
            index = headers.index("test_id")
        except ValueError:
            return set(), [], "missing test_id column"
        values: list[str] = []
        for row in ws.iter_rows(min_row=2, values_only=True):
            value = row[index] if index < len(row) else None
            if value is not None and str(value).strip():
                values.append(str(value).strip())
        counts = Counter(values)
        duplicates = sorted(value for value, count in counts.items() if count > 1)
        return set(values), duplicates, ""
    finally:
        wb.close()


def write_csv(path: Path, rows: list[dict[str, object]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = [
        "workbook", "feature_slug", "workbook_scenarios", "source_scenarios",
        "master_scenarios", "workbook_only_vs_source", "source_only_vs_workbook",
        "workbook_only_vs_master", "master_only_vs_workbook", "duplicate_ids",
        "status", "notes",
    ]
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--output-dir", default="qa-results/workbook-reconciliation")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()

    root = Path(args.repo_root).resolve()
    workbook_dir = root / "testing" / "workbooks"
    master_path = root / "testing" / "test-pack" / "scenarios.csv"
    source_root = root / "docs" / "product"
    output_dir = Path(args.output_dir)
    if not output_dir.is_absolute():
        output_dir = root / output_dir

    if not workbook_dir.exists():
        raise SystemExit(f"Workbook directory not found: {workbook_dir}")
    if not master_path.exists():
        raise SystemExit(f"Master scenario file not found: {master_path}")

    with master_path.open(newline="", encoding="utf-8-sig") as handle:
        master_rows = list(csv.DictReader(handle))
    master_by_feature: dict[str, set[str]] = {}
    for row in master_rows:
        feature = str(row.get("feature", "")).strip()
        test_id = str(row.get("test_id", "")).strip()
        if feature and test_id:
            master_by_feature.setdefault(feature, set()).add(test_id)
    master_ids = {str(row.get("test_id", "")).strip() for row in master_rows if str(row.get("test_id", "")).strip()}

    workbook_paths = sorted(workbook_dir.glob("*.xlsx"))
    rows: list[dict[str, object]] = []
    seen_features: set[str] = set()
    problems = 0

    for workbook in workbook_paths:
        feature = workbook.stem
        seen_features.add(feature)
        source_path = source_root / feature / "SCENARIOS.csv"
        source_exists = source_path.exists()
        source_ids = read_csv_ids(source_path) if source_exists else set()
        master_ids_for_feature = master_by_feature.get(feature, set())
        workbook_ids, duplicates, workbook_error = read_workbook(workbook)

        workbook_only_source = sorted(workbook_ids - source_ids) if source_exists else []
        source_only_workbook = sorted(source_ids - workbook_ids) if source_exists else []
        workbook_only_master = sorted(workbook_ids - master_ids_for_feature)
        master_only_workbook = sorted(master_ids_for_feature - workbook_ids)
        notes: list[str] = []
        if workbook_error:
            notes.append(workbook_error)
        if not source_exists:
            notes.append("No current docs/product/<feature>/SCENARIOS.csv; likely stale workbook requiring owner review.")
        if workbook_only_source:
            notes.append(f"{len(workbook_only_source)} workbook IDs absent from source CSV.")
        if source_only_workbook:
            notes.append(f"{len(source_only_workbook)} source IDs absent from workbook.")
        if workbook_only_master:
            notes.append(f"{len(workbook_only_master)} workbook IDs absent from master scenarios.csv.")
        if master_only_workbook:
            notes.append(f"{len(master_only_workbook)} master IDs absent from workbook.")
        if duplicates:
            notes.append(f"{len(duplicates)} duplicate scenario IDs in workbook.")

        if workbook_error or not source_exists:
            status = "STALE_OR_INVALID"
        elif workbook_only_source or source_only_workbook or workbook_only_master or master_only_workbook or duplicates:
            status = "MISMATCH"
        else:
            status = "MATCH"
        if status != "MATCH":
            problems += 1

        rows.append({
            "workbook": workbook.name,
            "feature_slug": feature,
            "workbook_scenarios": len(workbook_ids),
            "source_scenarios": len(source_ids) if source_exists else 0,
            "master_scenarios": len(master_ids_for_feature),
            "workbook_only_vs_source": ";".join(workbook_only_source),
            "source_only_vs_workbook": ";".join(source_only_workbook),
            "workbook_only_vs_master": ";".join(workbook_only_master),
            "master_only_vs_workbook": ";".join(master_only_workbook),
            "duplicate_ids": ";".join(duplicates),
            "status": status,
            "notes": " ".join(notes),
        })

    for feature, ids in sorted(master_by_feature.items()):
        if feature not in seen_features:
            problems += 1
            rows.append({
                "workbook": "",
                "feature_slug": feature,
                "workbook_scenarios": 0,
                "source_scenarios": len(read_csv_ids(source_root / feature / "SCENARIOS.csv")),
                "master_scenarios": len(ids),
                "workbook_only_vs_source": "",
                "source_only_vs_workbook": "",
                "workbook_only_vs_master": "",
                "master_only_vs_workbook": ";".join(sorted(ids)),
                "duplicate_ids": "",
                "status": "MISSING_WORKBOOK",
                "notes": "Master test scenarios exist but no matching feature workbook was found.",
            })

    summary = {
        "workbook_count": len(workbook_paths),
        "master_scenario_count": len(master_rows),
        "master_feature_count": len(master_by_feature),
        "matching_workbooks": sum(row["status"] == "MATCH" for row in rows),
        "stale_or_invalid_workbooks": sum(row["status"] == "STALE_OR_INVALID" for row in rows),
        "mismatched_workbooks": sum(row["status"] == "MISMATCH" for row in rows),
        "missing_workbooks": sum(row["status"] == "MISSING_WORKBOOK" for row in rows),
        "problem_count": problems,
        "source_of_truth": "docs/product/<feature>/SCENARIOS.csv; workbook and master pack must reconcile without discarding recorded evidence",
        "read_only": True,
    }
    write_csv(output_dir / "WORKBOOK-RECONCILIATION.csv", rows)
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / "WORKBOOK-RECONCILIATION.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))
    if args.strict and problems:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
