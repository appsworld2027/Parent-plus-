"""Tests for scripts/build-v6-rules-workbook.py. Run: python3 -m pytest scripts/tests/test_build_v6_rules_workbook.py"""
import csv, subprocess, sys
from pathlib import Path
import pytest
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[2]
TRACE = {r["id"]: r for r in csv.DictReader(open(ROOT / "docs/product/coach-v6/TRACE.csv"))}
NEW = ["V6-R-01"] + [f"V6-R-{n}" for n in range(75, 90)] + [f"V6-GAP-{n}" for n in range(21, 31)]


@pytest.fixture(scope="module")
def book(tmp_path_factory):
    out = tmp_path_factory.mktemp("w") / "rules.xlsx"
    subprocess.run([sys.executable, str(ROOT / "scripts/build-v6-rules-workbook.py"), str(out)], check=True, capture_output=True)
    return load_workbook(out)


def rows(book, name):
    ws = book[name]; heads = [c.value for c in ws[4]]
    return [dict(zip(heads, [c.value for c in r])) for r in ws.iter_rows(min_row=5) if r[0].value]


def test_v66_sheet_has_the_new_rules_the_changed_one_and_the_gaps(book):
    assert [r["Id"] for r in rows(book, "V6.6 new")] == NEW


def test_every_line_says_where_how_and_what_only_a_person_can_check(book):
    for r in rows(book, "V6.6 new"):
        for h in ("Kind", "What the app must do", "Where in the app", "How we check it", "Status", "Only a person can check"):
            assert r[h], (r["Id"], h)


def test_status_and_proof_come_from_the_register(book):
    for r in rows(book, "V6.6 new"):
        t = TRACE[r["Id"]]
        assert r["Status"] == t["status"]
        assert r["Test that proves it"] == ("\n".join(t["test_paths"].split(";")) if t["test_paths"] else "No test yet")


def test_every_rule_names_its_test(book):
    all_rules = rows(book, "Rules")
    assert len(all_rules) == sum(r["kind"] == "rule" for r in TRACE.values())
    assert all(r["Test that proves it"] for r in all_rules)


def test_the_first_sheet_leads_there(book):
    s = book["Start here"]; names = {s.cell(r, 1).value for r in range(11, 30)}
    assert "V6.6 new" in names and set(book.sheetnames) - {"Start here"} == names & set(book.sheetnames)
