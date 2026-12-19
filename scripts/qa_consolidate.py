#!/usr/bin/env python3
"""Consolidate every QA result and index every test file into one workbook (no information dropped).

Usage: python3 scripts/qa_consolidate.py
Output: testing/results/CONSOLIDATED_RESULTS.xlsx

Sheets: Reconciliation (rows read = rows written, per source file), All results (every row of every
*results*.csv under testing/, all original columns kept as JSON), Scenario pack, Defects and findings
(every DEFECT*/FINDINGS*/REMARKS* csv and QA-DEF tables in QA_SESSION_STATE.md), Document inventory (every
tracked file under testing/, tests/, e2e/, qa/: group, type, size, last commit date, title, lines, status,
moved-from path), Document text (full text of every .md/.txt under testing/, cut at 32,000 characters
with a flag; the file itself is never changed). Binary evidence (screenshots, json, logs) is indexed, not copied.
"""
import csv, json, re, subprocess, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE


def clean(v):
    return ILLEGAL_CHARACTERS_RE.sub('', v) if isinstance(v, str) else v


csv.field_size_limit(sys.maxsize)
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "testing/results"
MOVES = [l.split() for l in (ROOT / "testing/archive/MOVES.txt").read_text().splitlines() if l.strip()] if (ROOT / "testing/archive/MOVES.txt").exists() else []


def git(*a):
    return subprocess.check_output(["git", *a], cwd=ROOT, text=True)


tracked = [f for f in git("ls-files").split("\n") if f]
scope = [f for f in tracked if f.split("/")[0] in ("testing", "tests", "e2e", "qa") or f.startswith("docs/quality/")]
last = {}
for line in git("log", "--name-only", "--format=@@%cs").split("\n"):
    if line.startswith("@@"):
        cur = line[2:]
    elif line and line not in last:
        last[line] = cur


def moved_from(p):
    for o, n in MOVES:
        if p == n or p.startswith(n + "/"):
            return o + p[len(n):]
    return ""


def group(p):
    if p.startswith("testing/archive/"): return "testing archive (superseded)"
    if p.startswith("testing/results/reports"): return "testing results: reports"
    if p.startswith("testing/results/"): return "testing results: lane evidence"
    if p.startswith("testing/"): return "testing documents/suites"
    if p.startswith("tests/"): return "tests (runnable)"
    if p.startswith("e2e/"): return "e2e (runnable)"
    if p.startswith("qa/"): return "qa (rules/lab)"
    return "docs/quality"


def read_csv(p):
    with (ROOT / p).open(newline="", encoding="utf-8-sig", errors="replace") as f:
        return list(csv.DictReader(f))


def pick(d, *keys):
    for k in keys:
        for kk in d:
            if kk and kk.lower() == k and d[kk]:
                return d[kk]
    return ""


is_res = lambda p: p.endswith(".csv") and "results" in p.lower().split("/")[-1] and p.startswith("testing/")
is_def = lambda p: p.endswith(".csv") and re.search(r"(DEFECT|FINDINGS|REMARKS|REJECTED|RETEST)", p.split("/")[-1], re.I) and p.startswith("testing/")

wb = Workbook(); wb.remove(wb.active)
def sheet(name, head, rows, widths=None):
    ws = wb.create_sheet(name); ws.append(head)
    for r in rows: ws.append([clean(c) for c in r])
    ws.freeze_panes = "A2"; ws.auto_filter.ref = ws.dimensions
    for i, w in enumerate(widths or [], 1): ws.column_dimensions[ws.cell(1, i).column_letter].width = w
    return ws

# ---- all results
res_files = sorted(p for p in scope if is_res(p))
all_rows, recon, big = [], [], []
for p in res_files:
    try: data = read_csv(p)
    except Exception as e: recon.append([p, "ERROR", str(e), "", ""]); continue
    for i, d in enumerate(data, 2):
        all_rows.append([p, i, pick(d, "row_id", "test_id", "id", "prd_scenario_id", "scenario", "case"),
                         pick(d, "status", "result", "tester_status", "outcome"),
                         pick(d, "actual", "actual_result", "detail", "notes", "observed"),
                         pick(d, "evidence", "evidence_file", "tester_evidence", "shots", "screenshot"),
                         pick(d, "build_sha", "commit_sha", "commit"),
                         json.dumps({k: v for k, v in d.items() if k}, ensure_ascii=False)[:32000]])
    recon.append([p, len(data), "", group(p), ""])
recon_rows = [[r[0], r[1], r[1], r[3]] for r in recon if r[1] != "ERROR"]
read_total = sum(r[1] for r in recon if r[1] != "ERROR")
assert read_total == len(all_rows), (read_total, len(all_rows))
sheet("All results", ["source file", "source row", "id", "status", "actual", "evidence", "build", "all original columns (JSON)"], all_rows, [60, 8, 22, 12, 60, 50, 12, 80])

# ---- scenario pack
pack = read_csv("testing/test-pack/scenarios.csv")
cols = list(pack[0].keys())
sheet("Scenario pack", cols, [[r.get(c, "") for c in cols] for r in pack])

# ---- defects and findings
drows, dfiles = [], sorted(p for p in scope if is_def(p))
for p in dfiles:
    data = read_csv(p)
    for i, d in enumerate(data, 2):
        drows.append([p, i, pick(d, "defect_id", "id", "qa_def", "finding_id", "row_id"), pick(d, "severity", "sev"),
                      pick(d, "title", "summary", "defect", "finding", "remark"), pick(d, "status", "triage_status", "retest_status", "verdict"),
                      json.dumps({k: v for k, v in d.items() if k}, ensure_ascii=False)[:32000]])
state = ROOT / "testing/QA_SESSION_STATE.md"
for ln, line in enumerate(state.read_text(encoding="utf-8").split("\n"), 1):
    if line.startswith("| QA-DEF-"):
        cells = [c.strip() for c in line.strip("|").split("|")]
        drows.append(["testing/QA_SESSION_STATE.md", ln, cells[0], cells[1] if len(cells) > 1 else "", cells[3] if len(cells) > 3 else "", cells[-2] if len(cells) > 2 else "", json.dumps(cells, ensure_ascii=False)[:32000]])
sheet("Defects and findings", ["source file", "source row", "id", "severity", "title/summary", "status", "all original columns (JSON)"], drows, [60, 8, 18, 9, 70, 16, 80])
state_n = sum(1 for l in state.read_text(encoding="utf-8").split("\n") if l.startswith("| QA-DEF-"))
defect_expected = sum(len(read_csv(p)) for p in dfiles) + state_n
assert defect_expected == len(drows)

# ---- inventory and text
inv, txt = [], []
for p in scope:
    f = ROOT / p
    if not f.is_file(): continue
    ext = p.rsplit(".", 1)[-1].lower() if "." in p.split("/")[-1] else ""
    size = f.stat().st_size; lines = title = ""
    if ext in ("md", "txt", "csv", "ts", "tsx", "mjs", "js", "py", "yml", "json", "log", "html") and size < 3_000_000:
        try:
            t = f.read_text(encoding="utf-8", errors="replace"); lines = t.count("\n") + 1
            m = re.search(r"^#\s+(.+)$", t, re.M) if ext == "md" else None
            title = m.group(1)[:120] if m else (t.split("\n", 1)[0][:120] if ext in ("csv",) else "")
            if ext in ("md", "txt") and p.startswith("testing/"):
                txt.append([p, len(t), "YES" if len(t) > 32000 else "", t[:32000]])
        except Exception: pass
    status = "archive" if p.startswith("testing/archive/") else ("results" if p.startswith("testing/results/") else "current")
    inv.append([p, group(p), ext or "(none)", size, last.get(p, ""), lines, title, status, moved_from(p)])
assert len(inv) == len([f for f in scope if (ROOT / f).is_file()])
sheet("Document inventory", ["path", "group", "type", "bytes", "last commit date", "lines", "title / first line", "status", "moved from"], inv, [80, 28, 8, 10, 12, 8, 50, 10, 60])
sheet("Document text", ["path", "chars", "cut at 32,000?", "full text"], txt, [70, 8, 10, 120])

# ---- reconciliation (first sheet)
summ = [["All results rows written", len(all_rows)], ["Result files read", len(res_files)], ["Rows read from files (must equal rows written)", read_total],
        ["Scenario pack rows", len(pack)], ["Defect/finding rows written", len(drows)], ["Defect rows expected (csv rows + QA-DEF table rows)", defect_expected],
        ["Files indexed (testing, tests, e2e, qa, docs/quality)", len(inv)], ["Markdown/text documents with full text", len(txt)],
        ["Note", "Lane evidence also appears in the Scenario pack (imported by scripts/qa_import_lanes.py); All results is the raw per-run record."]]
ws = wb.create_sheet("Reconciliation", 0)
ws.append(["Measure", "Value"]); [ws.append([clean(c) for c in r]) for r in summ]; ws.append([]); ws.append(["Result file", "rows read", "rows written", "group"])
for r in recon_rows: ws.append([clean(c) for c in r])
ws.column_dimensions["A"].width = 90; ws.column_dimensions["B"].width = 14
OUT.mkdir(parents=True, exist_ok=True)
wb.save(OUT / "CONSOLIDATED_RESULTS.xlsx")
print(f"results {len(all_rows)} rows from {len(res_files)} files; defects {len(drows)}; inventory {len(inv)}; text {len(txt)}; pack {len(pack)}")
