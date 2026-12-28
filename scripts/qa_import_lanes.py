#!/usr/bin/env python3
"""Import QA lane result files (testing/<date>/Q*/RESULTS.csv) into the scenario pack.

Usage: python3 scripts/qa_import_lanes.py [--from 2026-12-16] [--refresh <YYYY-MM-DD>]
Then:  python3 scripts/qa_report.py --date <YYYY-MM-DD>

Appends one scenario row per lane result to testing/test-pack/scenarios.csv so that
scripts/qa_report.py (the one report format; see AGENTS.md A15) shows them with status,
actual result, evidence, defect id, build and tool. Idempotent: an id already in the pack is skipped.
--refresh takes all rows of that one day out of the pack and in again from the lane files, for a lane that added pictures
or corrected a row; other days stay as recorded.
The kind of test comes from the column `surface` (P314, 28 Dec 2026). A row is a browser test, which needs a picture to
count as PASS, unless its surface begins with a database, rules or server code and names no browser, app or screen.
Lane columns: row_id, plan_ref, persona, phase, surface, expected_before_run, steps, actual,
status, reason_if_not_pass, evidence (or shots), severity_guess, build_sha.
"""
import argparse, csv, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACK = ROOT / "testing/test-pack/scenarios.csv"
DEF = re.compile(r"QA-DEF-\d+")
NOT_SCREEN = re.compile(r"not the screen|\w+ phones at once", re.I)
SCREEN = re.compile(r"browser|chrom|webkit|safari|firefox|\bapps?\b|screen|sheet|phone|preview|home\b|\bui\b|wide|\d+ ?px|\b\d+x\d+|https?:|\b1809\d\b", re.I)
KINDS = ((re.compile(r"(the v[\d.]+ sql|(disposable |real |local |a real )*(database|postgres)|way-back files)", re.I), "Database"),
         (re.compile(r"(rules\b|safety words)", re.I), "Unit"),
         (re.compile(r"edge function code", re.I), "Integration"))


def kind_of(surface: str) -> str:
    text = NOT_SCREEN.sub("", surface or "").strip()
    if not SCREEN.search(text):
        for begins, kind in KINDS:
            if begins.match(text) and (kind != "Unit" or "not the screen" in surface.lower()):
                return kind
    return "Browser E2E"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="since", default="2026-12-16")
    ap.add_argument("--refresh", metavar="YYYY-MM-DD")
    a = ap.parse_args()
    with PACK.open(newline="", encoding="utf-8-sig") as f:
        rd = csv.DictReader(f)
        cols = rd.fieldnames
        rows = list(rd)
    if a.refresh:
        rows = [r for r in rows if not (r.get("source", "").startswith("QA program lane ") and r["source"].endswith(f"({a.refresh})"))]
    have = {r["test_id"] for r in rows}
    src = {r["test_id"]: r.get("source", "") for r in rows}
    added = 0
    for p in sorted((ROOT / "testing/results").glob("2026-12-*/Q*/RESULTS.csv")):
        date = p.parent.parent.name
        if date < a.since:
            continue
        lane = p.parent.name
        with p.open(newline="", encoding="utf-8-sig") as f:
            data = list(csv.DictReader(f))
        for d in data:
            rid = (d.get("row_id") or "").strip()
            if not rid:
                continue
            mine = f"QA program lane {lane} ({date})"
            if src.get(rid) == mine or src.get(f"{lane.split('-')[0]}-{rid}") == mine:
                continue  # already imported from this lane
            tid = rid if rid not in have else f"{lane.split('-')[0]}-{rid}"
            if tid in have:
                continue
            ev = d.get("evidence") or d.get("shots") or ""
            ev = "; ".join(f"testing/results/{date}/{lane}/{e.strip()}" if not e.strip().startswith("testing/") else e.strip()
                           for e in re.split(r"[;|]", ev) if e.strip())
            persona = d.get("persona") or ""
            blob = " ".join([d.get("plan_ref", ""), d.get("reason_if_not_pass", ""), d.get("actual", "")])
            r = {c: "" for c in cols}
            r.update(
                test_id=tid, area="Parent" if "parent" in persona.lower() else "Coach Plus",
                feature=f"{lane} / {d.get('phase','')}".strip(" /"), test_type=kind_of(d.get("surface")),
                priority={"S1": "P0", "S2": "P0", "S3": "P1"}.get((d.get("severity_guess") or "").strip(), "P2"),
                source=f"QA program lane {lane} ({date})", expected_basis=d.get("plan_ref", ""),
                preconditions=f"{persona}; {d.get('surface','')}".strip("; "), steps=d.get("steps", ""),
                expected_result=d.get("expected_before_run", ""), tester_status=d.get("status", ""),
                actual_result=d.get("actual", ""), tester_evidence=ev,
                issue_id=", ".join(sorted(set(DEF.findall(blob)))), environment="parentplus-dev preview",
                commit_sha=(d.get("build_sha") or "")[:8], date=date, remark_by=f"Claude QA {lane}")
            if d.get("reason_if_not_pass"):
                r["remark"] = d["reason_if_not_pass"]; r["remark_category"] = "Usability and flow"
            rows.append(r); have.add(tid); src[tid] = mine; added += 1
    with PACK.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(rows)
    print(f"added {added} scenario rows; pack now {len(rows)}")


if __name__ == "__main__":
    main()
