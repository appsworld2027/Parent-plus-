#!/usr/bin/env python3
"""Per-scenario QA report (HTML + Excel) built only from repository data.

Usage: python3 scripts/qa_report.py [--date YYYY-MM-DD] [--base-url URL]
Output: testing/results/reports/<date>/QA_Report.html and QA_Report.xlsx

Inputs: testing/test-pack/scenarios.csv; run result CSVs (testing/**/*results*.csv);
REMARKS.csv files; screenshots testing/**/<test_id>--<step>.png, .webp or .jpg; defect tables in
testing/QA_SESSION_STATE.md; testing/PROTOTYPE_PARITY.md.
--base-url (e.g. https://raw.githubusercontent.com/<owner>/<repo>/<branch>/) makes
image links absolute, for a copy published outside the repository.
"""
from __future__ import annotations
import argparse, collections, csv, datetime as dt, html, io, json, os, re
from pathlib import Path

STATUSES = ["PASS", "FAIL", "BLOCKED", "NOT APPLICABLE", "NOT RUN"]
REMARK_CATS = ["Usability and flow", "Visual and prototype parity", "Content and wording", "Accessibility",
               "Performance and reliability", "Trust, privacy and safety"]
NONUI_TYPES = {"unit", "database", "database/integration", "security", "authorization/security", "privacy",
               "performance", "concurrency", "integration", "load", "component", "data integrity", "reliability"}
IMPACT_ORDER = {"high": 0, "h": 0, "medium": 1, "m": 1, "low": 2, "l": 2}
EFFORT_ORDER = {"small": 0, "s": 0, "medium": 1, "m": 1, "large": 2, "l": 2}
PICTURES = (".png", ".webp", ".jpg", ".jpeg")
DEF_RE = re.compile(r"QA-DEF-\d+(?:/\d+)*")
CAT_ALIAS = {"wording": "Content and wording", "usability": "Usability and flow", "a11y": "Accessibility",
             "visual": "Visual and prototype parity", "performance": "Performance and reliability"}


def norm_status(s: str) -> str:
    s = (s or "").strip().upper()
    for k in STATUSES:
        if s.startswith(k):
            return k
    if s.startswith("N/A") or s == "NA":
        return "NOT APPLICABLE"
    return "NOT RUN" if not s else s.split()[0].strip("(;,")


def read_csv(p: Path):
    with p.open(newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def app_of(area: str) -> str:
    return "Parent" if "parent" in (area or "").lower() else ("Platform" if (area or "") in ("Platform", "Login") else "Coach")


NONUI_WORDS = ("unit", "database", "postgres", " db", "db ", "rls", "permission", "privacy", "security", "authorization", "api")


def is_ui(row) -> bool:
    t = (row.get("test_type") or "").strip().lower()
    if t in NONUI_TYPES or "browserless" in t:
        return False
    if "browser" in t or "e2e" in t or "playwright" in t:
        return True
    return not any(w in f" {t} " for w in NONUI_WORDS)


def md_tables(text: str):
    """Yield (header_cells, row_cells) for every markdown table row."""
    header = None
    for line in text.splitlines():
        if not line.strip().startswith("|"):
            header = None; continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if header is None:
            header = cells; continue
        if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
            continue
        yield header, cells


def index_screenshots(root: Path):
    idx = collections.defaultdict(list); by_name = {}
    for p in sorted(p for p in (root / "testing").rglob("*") if p.suffix.lower() in PICTURES):
        rel = p.relative_to(root).as_posix()
        if rel.startswith(("testing/results/reports/", "testing/archive/reports/", "testing/reports/")):
            continue
        by_name.setdefault(p.name, rel)
        if "--" in p.stem:
            idx[p.stem.split("--", 1)[0]].append(rel)
    return idx, by_name


def png_refs(text: str, root: Path, by_name):
    out = []
    for tok in re.split(r"[;,\s]+", text or ""):
        if tok.lower().endswith(PICTURES):
            if (root / tok).is_file():
                out.append(tok)
            elif Path(tok).name in by_name:
                out.append(by_name[Path(tok).name])
    return out


def prefix_refs(text: str, shots):
    """Evidence tokens such as dir/QA-X5-C04--*.json point at every screenshot named QA-X5-C04--*.png."""
    out = []
    for tok in re.split(r"[;,\s]+", text or ""):
        name = Path(tok).name
        if "--" in name and "*" in name:
            out += shots.get(name.split("--", 1)[0], [])
    return out


def scenario_screenshots(row, root, shots):
    """Resolve only evidence tied to this result or stored alongside its result file."""
    matches = []
    run_dirs = {Path(source).parent for source in row["sources"]}
    for token in re.split(r"[;,\s]+", row.get("tester_evidence") or ""):
        path = Path(token)
        if path.is_absolute() or ".." in path.parts:
            continue
        if token.startswith("testing/"):
            if path.suffix.lower() in PICTURES and (root / path).is_file():
                matches.append(path.as_posix())
            elif len(path.parts) >= 3:
                directory = path.parent.parent if path.parent.name in {"diagnostics", "findings", "screenshots"} else path.parent
                run_dirs.add(directory)
                if "--" in path.name and "*" in path.name:
                    matches.extend(image for image in shots.get(path.name.split("--", 1)[0], [])
                                   if Path(image).is_relative_to(directory))
        elif path.suffix.lower() in PICTURES:
            matches.extend(image for directory in run_dirs for image in shots.get(path.stem.split("--", 1)[0], [])
                           if Path(image).name == path.name and Path(image).is_relative_to(directory))
    if not matches:
        matches.extend(image for image in shots.get(row["test_id"], [])
                       if any(Path(image).is_relative_to(directory) for directory in run_dirs))
    return list(dict.fromkeys(matches))


def browserless(row) -> bool:
    ev = [t for t in re.split(r"[;,\s]+", row.get("tester_evidence") or "") if t]
    return bool(ev) and all(Path(t).name.startswith("vitest") or Path(t).parent.name == "vitest" or t.endswith((".test.ts", ".test.tsx")) for t in ev)


def build(root: Path):
    root = Path(root)
    rows = read_csv(root / "testing/test-pack/scenarios.csv")
    by_id = {}
    for r in rows:
        r["tester_status"] = norm_status(r.get("tester_status"))
        r["status_reason"] = r.get("status_reason") or (r.get("actual_result") if r["tester_status"] != "PASS" else "")
        r["app"] = app_of(r.get("area")); r["remarks"] = []; r["sources"] = []
        by_id[r["test_id"]] = r
    shots, by_name = index_screenshots(root)

    # Overlay run results onto rows the pack still shows NOT RUN (never overwrite a recorded result).
    alias = {}
    for p in sorted((root / "testing").rglob("*results*.csv")):
        try:
            data = read_csv(p)
        except Exception:
            continue
        for d in data:
            key = d.get("prd_scenario_id") or d.get("test_id") or d.get("id") or ""
            if d.get("test_id") and d.get("prd_scenario_id"):
                alias[d["test_id"]] = d["prd_scenario_id"]
            r = by_id.get(key)
            st = d.get("status") or d.get("result") or d.get("tester_status")
            if not r or not st:
                continue
            if r["tester_status"] == "NOT RUN" and not r.get("commit_sha"):
                r["tester_status"] = norm_status(st)
                r["status_reason"] = d.get("status_reason") or d.get("reason") or ""
                r["actual_result"] = r.get("actual_result") or d.get("actual_result") or d.get("actual") or d.get("detail") or d.get("notes") or ""
                ev = d.get("evidence_file") or d.get("evidence") or d.get("tester_evidence") or ""
                r["tester_evidence"] = "; ".join(x for x in [r.get("tester_evidence"), ev] if x)
                r["date"] = r.get("date") or d.get("date", "")
                r["commit_sha"] = r.get("commit_sha") or d.get("commit_sha") or d.get("commit", "")
                r["issue_id"] = r.get("issue_id") or d.get("issue_id", "")
                r["environment"] = r.get("environment") or d.get("environment", "")
                r["sources"].append(p.relative_to(root).as_posix())
            if d.get("remark"):
                r["remarks"].append(_remark(d, p.relative_to(root).as_posix()))

    for r in rows:
        if r.get("remark"):
            r["remarks"].insert(0, _remark(r, "testing/test-pack/scenarios.csv"))
    unmatched = []
    for p in sorted((root / "testing").rglob("REMARKS*.csv")):
        for d in read_csv(p):
            r = by_id.get(alias.get(d.get("test_id", ""), d.get("test_id", "")))
            if d.get("remark"):
                m = _remark(d, p.relative_to(root).as_posix())
                if r:
                    r["remarks"].append(m)
                else:
                    unmatched.append(dict(test_id=d.get("test_id", ""), feature="cross-cutting", app="Coach + Parent", remarks=[m]))
    for r in rows:
        seen = set(); uniq = []
        for m in r["remarks"]:
            k = m["remark"].strip().lower()
            if k not in seen:
                seen.add(k); uniq.append(m)
        r["remarks"] = uniq
        r["screenshots"] = scenario_screenshots(r, root, shots)
        if r["tester_status"] == "PASS" and is_ui(r) and not r["screenshots"]:
            r["recorded_status"] = "PASS"
            r["tester_status"] = "BLOCKED"
            r["status_reason"] = "Recorded PASS is unverified because this result has no linked screenshot."
        if r["tester_status"] != "PASS" and not r["status_reason"]:
            r["status_reason"] = r.get("actual_result") or "No executed evidence or specific reason was recorded."

    rules = tool_rules(root); fpm = feature_pm(root)
    for r in rows:
        r["tool"] = tool_of(r, rules)
        add_pm(r, fpm)
    defects = parse_defects(root, by_name, rows, shots)
    parity = parse_parity(root, by_name)
    improvements = merge_improvements(rows + unmatched)
    summary = summarise(root, rows, defects, improvements, unmatched)
    summary["by_tool"] = by_tool(rows, recorded_by_tool(root, rules))
    return dict(rows=rows, rows_by_id=by_id, defects=defects, parity=parity, improvements=improvements, summary=summary)


# ---------------------------------------------------------------- AI tool attribution
TOOL_NAMES = [("codex", "Codex"), ("claude", "Claude Code"), ("gemini", "Gemini"), ("chatgpt", "ChatGPT"), ("gpt", "ChatGPT")]
TOOL_ORDER = ["Claude Code", "Codex", "Gemini", "ChatGPT", "Automated CI (GitHub Actions)", "Not recorded"]
TOOL_NOTES = {"Gemini": "Cannot execute tests (qa/ai-qa/README.md section 0.1): review and remarks only.",
              "ChatGPT": "Cannot execute tests (qa/ai-qa/README.md section 0.1): review and remarks only.",
              "Not recorded": "Executed rows whose remark_by and evidence folder name no tool."}


def tool_rules(root):
    p = root / "testing/qa-runs/TOOL_ATTRIBUTION.csv"
    rules = [(d["path_prefix"].strip(), d["tool"].strip()) for d in read_csv(p) if d.get("path_prefix", "").strip()] if p.is_file() else []
    return sorted(rules, key=lambda x: -len(x[0]))


def tool_of(r, rules):
    """remark_by naming a tool wins; else the longest TOOL_ATTRIBUTION prefix matching an evidence path."""
    for by in [r.get("remark_by", "")] + [m.get("by", "") for m in r.get("remarks", [])]:
        low = (by or "").lower()
        for key, name in TOOL_NAMES:
            if key in low:
                return name
    paths = re.findall(r"testing/[\w./-]+", " ".join([r.get("tester_evidence", "")] + list(r.get("screenshots", []))))
    for prefix, tool in rules:
        if any(x.startswith(prefix) for x in paths):
            return tool
    return "Not recorded"


def recorded_by_tool(root, rules):
    """Every status a lane wrote in its own results file, including results later superseded in the pack."""
    c = collections.Counter()
    for p in sorted((root / "testing").rglob("*results*.csv")):
        rel = p.relative_to(root).as_posix()
        if "archived" in p.name or rel.startswith(("testing/results/reports/", "testing/archive/reports/", "testing/reports/")):
            continue
        tool = next((t for prefix, t in rules if rel.startswith(prefix)), "Not recorded")
        for d in read_csv(p):
            if norm_status(d.get("tester_status") or d.get("status") or d.get("result") or "") in STATUSES[:4]:
                c[tool] += 1
    return c


def by_tool(rows, recorded=None):
    c = collections.OrderedDict((t, dict(tool=t, executed=0, PASS=0, FAIL=0, BLOCKED=0, **{"NOT APPLICABLE": 0}, remarks=0, recorded=(recorded or {}).get(t, 0), folders=set(), note=TOOL_NOTES.get(t, "")))
                                for t in TOOL_ORDER)
    for r in rows:
        if r["tester_status"] == "NOT RUN":
            continue
        x = c.setdefault(r["tool"], dict(tool=r["tool"], executed=0, PASS=0, FAIL=0, BLOCKED=0, **{"NOT APPLICABLE": 0}, remarks=0, recorded=(recorded or {}).get(r["tool"], 0), folders=set(), note=""))
        if r["tester_status"] in x:
            x[r["tester_status"]] += 1
        x["executed"] += r["tester_status"] in ("PASS", "FAIL")
        x["remarks"] += len(r["remarks"])
        for path in re.findall(r"testing/[\w.-]+/[\w.-]+", " ".join([r.get("tester_evidence", "")] + list(r["screenshots"]))):
            x["folders"].add(path)
    out = []
    for x in c.values():
        x["folders"] = sorted(x["folders"]); out.append(x)
    return out


# ---------------------------------------------------------------- plain product language
TYPE_PLAIN = [(("author", "permission", "privacy", "security"), "keeps data private: only the right people can see or change it"),
              (("accessib",), "works for everyone, including screen-reader, keyboard and large-text users"),
              (("failure", "recovery", "negative"), "handles mistakes and outages without losing work"),
              (("boundary", "validation"), "handles edge values and wrong input correctly"),
              (("concurrency",), "stays correct when two people or tabs act at the same time"),
              (("performance",), "is fast enough on a real phone and network"),
              (("compatib", "device"), "works on the phones and browsers families use"),
              (("localization", "time"), "uses Indian time, dates and rupees correctly"),
              (("database", "integrity", "integration", "disposable"), "saves the right data and keeps its history"),
              (("wording", "usability", "ui state", "empty"), "is clear and easy to understand"),
              (("observab",), "leaves a clear trail for support without leaking personal data"),
              (("regression", "smoke"), "still works after recent changes"),
              (("unit", "component"), "behaves correctly in its building blocks (automated check)")]
PRI_RISK = {"P0": "If this fails, it blocks launch.", "P1": "If this fails, users get wrong results or extra friction.",
            "P2": "Polish: fix when convenient."}
SEV_IMPACT = {"S1": "Stops launch: users cannot finish a core task, or data is at risk.",
              "S2": "Blocks founder testing: a key promise to coaches or parents is broken.",
              "S3": "Users get wrong results or extra friction; fix before launch.",
              "S4": "Minor polish; fix when convenient."}


def feature_pm(root):
    p = root / "testing/test-pack/FEATURE_PM.csv"
    return {d["feature"].strip(): d for d in read_csv(p)} if p.is_file() else {}


def add_pm(r, fpm):
    clean = lambda v: re.sub(r"^(\s*\[[^\]]*\]\s*)+", "", (v or "").strip()).strip()
    parts = [(k, clean(r.get(f))) for k, f in (("Before", "preconditions"), ("Do", "steps"), ("Data", "input"))]
    r["what_we_test"] = "\n".join(f"{k}: {v}" for k, v in parts if v and v not in ("—", "-"))
    f = fpm.get(r.get("feature", ""), {})
    r["pm_name"] = (f.get("plain_name") or "").strip() or (r.get("feature") or r.get("area") or "This feature").replace("-", " ").capitalize()
    tt = (r.get("test_type") or "").lower()
    phrase = next((t for keys, t in TYPE_PLAIN if any(k in tt for k in keys)), "works as promised")
    exp = (r.get("expected_result") or "").strip().rstrip(".")
    r["pm_what"] = f"{r['pm_name']}: checks that it {phrase}." + (f" Expected: {exp}." if exp else "")
    why = (f.get("why_it_matters") or "").strip() or f"Part of {r.get('area') or r['pm_name']}."
    r["pm_why"] = (why + " " + PRI_RISK.get((r.get("priority") or "").strip(), "")).strip()


def _remark(d, src):
    cat = (d.get("remark_category") or "").strip()
    cat = CAT_ALIAS.get(cat.lower(), cat)
    imp = d.get("impact", "").strip(); eff = d.get("effort", "").strip()
    imp = {"h": "High", "m": "Medium", "l": "Low"}.get(imp.lower(), imp)
    eff = {"s": "Small", "m": "Medium", "l": "Large"}.get(eff.lower(), eff)
    return dict(category=cat, remark=d.get("remark", "").strip(), suggestion=d.get("suggestion", "").strip(),
                impact=imp, effort=eff,
                evidence=d.get("remark_evidence", "").strip(), by=d.get("remark_by", "").strip(), source=src)


def parse_defects(root, by_name, rows, shots):
    p = root / "testing/QA_SESSION_STATE.md"
    if not p.is_file():
        return []
    out = collections.OrderedDict()
    for header, cells in md_tables(p.read_text(encoding="utf-8")):
        if not cells or not DEF_RE.fullmatch(cells[0].strip("*` ")):
            continue
        h = [x.lower() for x in header]
        get = lambda *names: next((cells[i] for i, x in enumerate(h) if i < len(cells) and any(n in x for n in names)), "")
        did = cells[0].strip("*` ")
        d = out.setdefault(did, dict(id=did, severity="", summary="", status="", retest="", suspected_file="",
                                     screenshots=[], steps="", expected="", actual="", app="", area="", owner="", commit="", evidence=""))
        for k, v in dict(severity=get("sev"), summary=get("summary", "title"), status=get("status", "state"),
                         retest=get("hosted", "retest", "confirm"), app=get("app"), area=get("area"),
                         steps=get("steps"), expected=get("expected"), actual=get("actual"),
                         evidence=get("screenshot", "evidence"), commit=get("commit", "seen on"),
                         suspected_file=get("suspected"), owner=get("owner")).items():
            if v:
                d[k] = v
    for d in out.values():
        text = " ".join([d["summary"], d["retest"], d["status"]])
        m = re.search(r"`([\w./-]+\.(?:tsx?|jsx?|sql|py|mjs))`", text)
        d["suspected_file"] = d["suspected_file"] or (m.group(1) if m else "")
        d["screenshots"] = png_refs(d["evidence"].replace("`", "") + " " + text.replace(",", " "), root, by_name)
        d["screenshots"] += [x for x in prefix_refs(text, shots) if x not in d["screenshots"]]
        ids = d["id"].split("/")
        ids = [ids[0]] + ["QA-DEF-" + x for x in ids[1:]]
        linked = [r for r in rows if any(i in (r.get("issue_id") or "") for i in ids)]
        for r in linked:
            d["screenshots"] += [s for s in r["screenshots"] if s not in d["screenshots"]]
        if linked:
            r = linked[0]
            d["steps"] = d["steps"] or r.get("steps", "")
            d["expected"] = d["expected"] or r.get("expected_result", "")
            d["actual"] = d["actual"] or r.get("actual_result", "")
            d["commit"] = d["commit"] or r.get("commit_sha", "")
            d["linked"] = [x["test_id"] for x in linked]
        else:
            d["linked"] = []
        for i in ids:
            d["screenshots"] += [s for k, v in shots.items() if i in k for s in v if s not in d["screenshots"]]
        low = (d["summary"] + " " + d["severity"]).lower()
        d["app"] = d["app"] or ("Parent" if "parent" in low and "coach" not in low else ("Coach + Parent" if "parent" in low else "Coach"))
        st = d["status"].lower()
        d["open"] = not st.startswith(("fixed", "closed", "retired", "done", "verified"))
        d["owner"] = d["owner"] or ("build lane" if "build" in st else "fix lane" if "fix" in st else "QA tooling" if "tooling" in low
                      else "unassigned (next fix track)")
        d["sev_code"] = (re.search(r"S[1-4]", d["severity"]) or [""])[0]
        d["pm_impact"] = SEV_IMPACT.get(d["sev_code"], "Impact not rated yet.") + f" Affects: {d['app']}."
    return sorted(out.values(), key=lambda d: (d["sev_code"] or "S9", d["id"]))


def _norm_screen(text):
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))


def _parity_key(stem):
    """Screen name of a side-by-side parity image, or '' for single captures.
    Accepts <prefix>PARITY--<Screen>-prototype-vs-app and PARITY-<screen>--prototype-vs-app (Q18 lanes)."""
    if "prototype-vs-app" not in stem.lower():
        return ""
    head, _, tail = stem.partition("--")
    name = tail if tail.lower() != "prototype-vs-app" else head.split("PARITY-", 1)[-1]
    return _norm_screen(name.replace("prototype-vs-app", ""))


def parse_parity(root, by_name=None):
    p = root / "testing/PROTOTYPE_PARITY.md"
    if not p.is_file():
        return []
    shots = sorted((root / "testing").rglob("*PARITY*--*.png"))
    by_name = index_screenshots(root)[1] if by_name is None else by_name
    out = []
    for header, cells in md_tables(p.read_text(encoding="utf-8")):
        if not header or header[0].lower() != "screen" or len(cells) < 4:
            continue
        h = [x.lower() for x in header]
        get = lambda n: next((cells[i] for i, x in enumerate(h) if n in x and i < len(cells)), "")
        screen = cells[0]
        named = [m for m in re.findall(r"testing/[\w./()-]+\.png", " ".join(cells)) if (root / m).is_file()]
        imgs = named or [s.relative_to(root).as_posix() for s in shots if _parity_key(s.stem) and _parity_key(s.stem) == _norm_screen(screen)]
        pair = png_refs(get("prototype screenshot"), root, by_name) + png_refs(get("app screenshot"), root, by_name)
        out.append(dict(screen=screen, functional=get("functional"), visual=get("visual"), severity=get("severity"),
                        defect=get("defect"), screenshots=pair or imgs))
    return out


def merge_improvements(rows):
    groups = collections.OrderedDict()
    for r in rows:
        for m in r["remarks"]:
            key = (r.get("feature", ""), re.sub(r"\W+", " ", m["remark"].lower()).strip())
            g = groups.get(key)
            if g is None:
                groups[key] = g = dict(feature=r.get("feature", ""), app=r.get("app", ""), count=0, test_ids=[], **m)
            g["count"] += 1; g["test_ids"].append(r["test_id"])
    return sorted(groups.values(), key=lambda g: (IMPACT_ORDER.get(g["impact"].lower(), 3),
                                                  EFFORT_ORDER.get(g["effort"].lower(), 3), g["feature"]))


def summarise(root, rows, defects, improvements, extra=()):
    st = collections.Counter(r["tester_status"] for r in rows)
    executed = [r for r in rows if r["tester_status"] in {"PASS", "FAIL"}]
    def cov(key):
        c = collections.defaultdict(lambda: [0, 0, 0])
        for r in rows:
            c[r.get(key) or "-"][1] += 1
            if r["tester_status"] in {"PASS", "FAIL"}:
                c[r.get(key) or "-"][0] += 1
            if r["tester_status"] == "PASS":
                c[r.get(key) or "-"][2] += 1
        return sorted(([k, *v] for k, v in c.items()), key=lambda x: (-x[1], -x[2], x[0]))
    passes = [r for r in rows if r["tester_status"] == "PASS"]
    blocking = [d for d in defects if d["open"] and d["sev_code"] in ("S1", "S2")]
    state = root / "testing/QA_SESSION_STATE.md"
    state_text = state.read_text(encoding="utf-8") if state.is_file() else ""
    preview_match = re.search(r"Preview under test:\*\*\s*(.+?)(?:\s·|\n)", state_text)
    preview = preview_match.group(1).strip() if preview_match else ""
    base = re.search(r"\*\*Base:\*\*[^\n]*?@\s*`?([a-f0-9]{40})", state_text)
    review = re.search(r"\*\*Independent review verdict:\*\*\s*(NOT READY|READY) @ ([a-f0-9]{40})(?: — (.+))?", state_text)
    blockers = ", ".join(d["id"] for d in blocking)
    if base and review and base[1] == review[2] and (review[1] != "READY" or not blockers):
        verdict = review[1] + (f": {review[3]}" if review[3] else "")
    else:
        verdict = "NOT READY: independent review pending for the target commit."
    if blockers:
        verdict += f" Open S1/S2 defects: {blockers}."
    sev = collections.Counter(d["sev_code"] or "?" for d in defects if d["open"])
    remarks = [m for r in list(rows) + list(extra) for m in r["remarks"]]
    return dict(
        total=len(rows), executed=len(executed), status={k: st.get(k, 0) for k in STATUSES} | {k: v for k, v in st.items() if k not in STATUSES},
        pass_rate=round(100 * st["PASS"] / max(1, st["PASS"] + st["FAIL"]), 1),
        commits=sorted({r.get("commit_sha", "") for r in executed if r.get("commit_sha")}),
        dates=sorted({r.get("date", "") for r in executed if r.get("date")}), preview=preview,
        by_app=cov("app"), by_area=cov("area"), by_type=cov("test_type"),
        defects_by_sev=dict(sorted(sev.items())), defects_open=sum(d["open"] for d in defects), defects_total=len(defects),
        remarks_by_cat=collections.Counter(m["category"] or "-" for m in remarks).most_common(),
        remarks_by_impact=collections.Counter(m["impact"] or "-" for m in remarks).most_common(),
        improvements=len(improvements), blocking=[d["id"] for d in blocking], verdict=verdict,
        ui_pass_without_screenshot=[r["test_id"] for r in passes if is_ui(r) and not r["screenshots"]],
        browserless_pass=[r["test_id"] for r in rows if r.get("recorded_status") == "PASS" and browserless(r)],
        nonui_pass_without_screenshot=[r["test_id"] for r in passes if not is_ui(r) and not r["screenshots"]],
    )


# ---------------------------------------------------------------- rendering
def _link(path, out_dir, root, base_url):
    return (base_url.rstrip("/") + "/" + path) if base_url else os.path.relpath(root / path, out_dir).replace(os.sep, "/")


def _data_thumb(root, rel, w=220, cache={}):
    import base64
    from PIL import Image as PImage
    if rel not in cache:
        try:
            im = PImage.open(root / rel).convert("RGB"); im.thumbnail((w, w * 2))
            b = io.BytesIO(); im.save(b, "JPEG", quality=70); cache[rel] = "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
        except Exception:
            cache[rel] = ""
    return cache[rel]


def render_html(data, out_dir: Path, root: Path, base_url=None, date="", embed_thumbs=False):
    s = data["summary"]; L = lambda p: _link(p, out_dir, root, base_url); e = html.escape
    T = (lambda p: _data_thumb(root, p) or L(p)) if embed_thumbs else L
    rows = [dict(id=r["test_id"], app=r["app"], area=r.get("area", ""), feature=r.get("feature", ""), type=r.get("test_type", ""),
                 pri=r.get("priority", ""), exp=r.get("expected_result", ""), act=r.get("actual_result", ""),
                 st=r["tester_status"], ev=r.get("tester_evidence", ""), commit=r.get("commit_sha") or "", date=r.get("date", ""), reason=r["status_reason"], environment=r.get("environment", ""),
                 defect=r.get("issue_id", ""), tool=r.get("tool", ""), wwt=r.get("what_we_test", ""), pmw=r.get("pm_what", ""), pmy=r.get("pm_why", ""), shots=[[L(x), x] for x in r["screenshots"]],
                 rm=[dict(m, ev=[L(x) for x in png_refs(m["evidence"], root, {})]) for m in r["remarks"]]) for r in data["rows"]]
    def table(head, body):
        return "<table><thead><tr>" + "".join(f"<th>{e(h)}</th>" for h in head) + "</tr></thead><tbody>" + \
               "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in body) + "</tbody></table>"
    thumbs = lambda xs: " ".join(f'<a href="{e(L(x))}" target="_blank"><img loading="lazy" class="th" src="{e(T(x))}" alt="{e(Path(x).name)}"></a>' for x in xs) or '<span class="mute">none</span>'
    cov = lambda c: table(["Group", "Executed", "Total", "PASS"], [[e(str(x[0])), x[1], x[2], x[3]] for x in c])
    st_cards = "".join(f'<div class="card s-{k.replace(" ", "")}"><b>{v}</b><span>{e(k)}</span></div>' for k, v in s["status"].items())
    defects = table(["ID", "Sev", "App", "Area", "Commit", "Summary", "Business impact", "Steps", "Expected", "Actual", "Screenshot", "Suspected file", "Status", "Owner", "Retest / hosted"],
                    [[f"<b>{e(d['id'])}</b>", e(d["severity"]), e(d["app"]), e(d["area"]), e(d["commit"]), e(d["summary"]), e(d["pm_impact"]), e(d["steps"]) + (f"<div class='mute'>scenarios: {e(', '.join(d['linked'][:6]))}</div>" if d["linked"] else ""),
                      e(d["expected"]), e(d["actual"]), thumbs(d["screenshots"][:3]), f"<code>{e(d['suspected_file'])}</code>", e(d["status"]), e(d["owner"]), e(d["retest"])] for d in data["defects"]])
    parity = table(["Screen", "Functional gaps", "Visual gaps", "Severity", "Defect", "Prototype vs app"],
                   [[f"<b>{e(p['screen'])}</b>", e(p["functional"]), e(p["visual"]), e(p["severity"]), e(p["defect"]),
                     " ".join(f'<a href="{e(L(x))}" target="_blank"><img loading="lazy" class="wide" src="{e(T(x))}"></a>' for x in p["screenshots"]) or '<span class="mute">no side-by-side capture</span>'] for p in data["parity"]])
    imps = table(["#", "Impact", "Effort", "Feature", "Category", "Remark", "Suggestion", "Seen in", "By"],
                 [[i + 1, e(g["impact"]), e(g["effort"]), e(g["feature"]), e(g["category"]), e(g["remark"]), e(g["suggestion"]),
                   f"{g['count']} scenario(s): {e(', '.join(g['test_ids'][:5]))}{' …' if g['count'] > 5 else ''}", e(g["by"])] for i, g in enumerate(data["improvements"])])
    tools = table(["AI tool", "Current results: executed (PASS+FAIL)", "PASS", "FAIL", "BLOCKED", "N/A", "Remarks", "All results it recorded (incl. superseded)", "Run folders", "Note"],
                  [[f"<b>{e(t['tool'])}</b>", t["executed"], t["PASS"], t["FAIL"], t["BLOCKED"], t["NOT APPLICABLE"], t["remarks"], t["recorded"],
                    e(", ".join(sorted({"/".join(f.split("/")[:3]) for f in t["folders"]})[:12])), e(t["note"])] for t in s["by_tool"]])
    pass_gap = s["ui_pass_without_screenshot"]
    verdict_cls = "bad" if s["verdict"].startswith("NOT") else "good"
    rows_json = json.dumps(rows).replace("</", "<\\/")
    thumbs_json = json.dumps({x: T(x) for r in data["rows"] for x in r["screenshots"]}).replace("</", "<\\/")
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Parent Plus QA Report</title><style>
:root{{--bg:#fff;--fg:#1d2430;--mute:#667085;--line:#e4e7ec;--soft:#f5f7fa;--pass:#147a3d;--fail:#b42318;--blk:#b54708;--na:#475467;--acc:#3538cd}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--bg:#12151b;--fg:#e6e9ef;--mute:#98a2b3;--line:#2a313c;--soft:#1a1f27;--pass:#4ade80;--fail:#f87171;--blk:#fbbf24;--na:#a3aab5;--acc:#a5b4fc}}}}
:root[data-theme="dark"]{{--bg:#12151b;--fg:#e6e9ef;--mute:#98a2b3;--line:#2a313c;--soft:#1a1f27;--pass:#4ade80;--fail:#f87171;--blk:#fbbf24;--na:#a3aab5;--acc:#a5b4fc}}
body{{background:var(--bg);color:var(--fg);font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;margin:0;padding:16px}}
main{{max-width:1500px;margin:auto}} h1{{font-size:24px}} h2{{margin-top:36px;border-bottom:2px solid var(--line);padding-bottom:4px}}
table{{border-collapse:collapse;width:100%;font-size:13px}} th,td{{border:1px solid var(--line);padding:6px;vertical-align:top;text-align:left}}
th{{background:var(--soft);position:sticky;top:0}} .wrap{{overflow-x:auto}} .mute{{color:var(--mute)}} code{{font-size:12px}}
.cards{{display:flex;flex-wrap:wrap;gap:8px}} .card{{border:1px solid var(--line);border-radius:8px;padding:8px 14px;min-width:110px}} .card b{{display:block;font-size:22px}}
.s-PASS b,.st-PASS{{color:var(--pass)}} .s-FAIL b,.st-FAIL{{color:var(--fail)}} .s-BLOCKED b,.st-BLOCKED{{color:var(--blk)}} .st-NOTRUN,.st-NOTAPPLICABLE{{color:var(--na)}}
.verdict{{padding:12px;border-radius:8px;font-weight:600;margin:12px 0}} .verdict.bad{{background:color-mix(in srgb,var(--fail) 14%,transparent)}} .verdict.good{{background:color-mix(in srgb,var(--pass) 14%,transparent)}}
img.th{{width:96px;height:72px;object-fit:cover;object-position:top;border:1px solid var(--line);border-radius:4px}} img.wide{{width:320px;min-height:200px;border:1px solid var(--line)}}
.grid3{{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}}
.filters{{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:2}} select,input,button{{font:inherit;padding:4px 6px;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:4px}}
.rm{{border-left:3px solid var(--acc);padding-left:6px;margin:4px 0}} .pill{{font-size:11px;border:1px solid var(--line);border-radius:10px;padding:0 6px;margin-right:4px}}
</style></head><body><main>
<h1>Parent Plus QA Report</h1><p class="mute">Generated {e(date)} by <code>scripts/qa_report.py</code> from repository data only. Every status comes from a recorded run; NOT RUN rows were not executed.</p>

<h2 id="summary">1. Executive summary</h2>
<div class="verdict {verdict_cls}">Founder-testing readiness: {e(s['verdict'])}</div>
<p><b>Preview tested:</b> {e(s['preview'] or 'not recorded')}<br><b>Commits tested:</b> {e(', '.join(s['commits']) or '-')}<br><b>Run dates:</b> {e(', '.join(s['dates']) or '-')}</p>
<p><b>Coverage:</b> {s['executed']} of {s['total']} scenarios executed ({round(100*s['executed']/max(1,s['total']),1)}%). <b>Pass rate</b> (PASS / (PASS+FAIL)): {s['pass_rate']}%.</p>
<div class="cards">{st_cards}</div>
<p><b>UI PASS rows without a screenshot:</b> {len(pass_gap)}{(' — ' + e(', '.join(pass_gap))) if pass_gap else ''}. Non-UI PASS rows (unit/database/security, evidence is test output): {len(s['nonui_pass_without_screenshot'])}. PASS rows proven only by browserless tests (Vitest, no browser; not UI certification): {len(s['browserless_pass'])}.</p>
<div class="grid3"><div><h3>Open defects by severity</h3>{table(['Severity','Open'], [[e(k), v] for k, v in s['defects_by_sev'].items()])}<p class="mute">{s['defects_open']} open of {s['defects_total']} recorded.</p></div>
<div><h3>Remarks by category</h3>{table(['Category','Remarks'], [[e(k), v] for k, v in s['remarks_by_cat']])}</div>
<div><h3>Remarks by impact</h3>{table(['Impact','Remarks'], [[e(k), v] for k, v in s['remarks_by_impact']])}</div></div>
<div class="grid3"><div><h3>By app</h3>{cov(s['by_app'])}</div><div><h3>By area</h3>{cov(s['by_area'])}</div><div><h3>By test type</h3><div class="wrap" style="max-height:420px;overflow:auto">{cov(s['by_type'])}</div></div></div>

<h2 id="by-tool">By AI tool</h2><p class="mute">Who executed each result. Rule: a remark_by naming a tool wins; otherwise the evidence folder is matched against <code>testing/qa-runs/TOOL_ATTRIBUTION.csv</code>. "Current results" count the latest result per scenario in the pack, so a row re-run later by another tool counts for that tool; "All results it recorded" counts every PASS/FAIL/BLOCKED/N/A row in the tool's own lane results files. NOT RUN rows are not counted. Filter the scenario table by tool below.</p><div class="wrap">{tools}</div>

<h2 id="scenarios">2. Scenario results</h2>
<div class="filters"><input id="q" placeholder="Search id, feature, text…" size="28">
<select id="fst"><option value="">All statuses</option>{''.join(f'<option>{k}</option>' for k in STATUSES)}</select>
<select id="fapp"><option value="">All apps</option></select><select id="farea"><option value="">All areas</option></select>
<select id="ftype"><option value="">All types</option></select><select id="ftool"><option value="">All AI tools</option></select><select id="fcat"><option value="">Any remark category</option><option value="*">Has a remark</option>{''.join(f'<option>{c}</option>' for c in REMARK_CATS)}</select>
<label><input type="checkbox" id="fexec" checked> executed only</label>
<select id="sort"><option value="st">Sort: status</option><option value="id">Sort: test id</option><option value="area">Sort: area</option><option value="pri">Sort: priority</option></select>
<span id="count" class="mute"></span><button id="more">Show more</button></div>
<div class="wrap"><table id="sc"><thead><tr><th>Test id</th><th>App / area / feature</th><th>What we test · Why it matters</th><th>Type · Pri</th><th>Expected</th><th>Actual</th><th>Status</th><th>Commit · date</th><th>Evidence</th><th>Defect</th><th>Remarks (category · remark · suggestion · impact · effort · evidence · by)</th></tr></thead><tbody></tbody></table></div>

<h2 id="defects">3. Defect register</h2><div class="wrap">{defects}</div>
<h2 id="parity">4. Prototype parity (v4 prototype vs app)</h2><p class="mute">Source: testing/PROTOTYPE_PARITY.md. Side-by-side images: left prototype, right app.</p><div class="wrap">{parity}</div>
<h2 id="improvements">5. Improvement list</h2><p class="mute">Expert remarks merged per feature, deduplicated, sorted by impact then effort. Suggestions are not separately approved; the founder decides which become work.</p><div class="wrap">{imps}</div>
</main>
<script id="data" type="application/json">{rows_json}</script>
<script id="thumbs" type="application/json">{thumbs_json}</script>
<script>
const R=JSON.parse(document.getElementById('data').textContent),TH=JSON.parse(document.getElementById('thumbs').textContent);const $=id=>document.getElementById(id);let limit=300;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}}[c]));
const ord={{FAIL:0,BLOCKED:1,PASS:2,'NOT APPLICABLE':3,'NOT RUN':4}};
for(const [id,k] of [['fapp','app'],['farea','area'],['ftype','type'],['ftool','tool']]){{[...new Set(R.map(r=>r[k]))].sort().forEach(v=>$(id).add(new Option(v,v)))}}
function draw(){{const q=$('q').value.toLowerCase(),st=$('fst').value,ap=$('fapp').value,ar=$('farea').value,ty=$('ftype').value,ca=$('fcat').value,ex=$('fexec').checked,so=$('sort').value;
let L=R.filter(r=>(!st||r.st===st)&&(!ap||r.app===ap)&&(!ar||r.area===ar)&&(!ty||r.type===ty)&&(!$('ftool').value||r.tool===$('ftool').value)&&(!ex||r.st!=='NOT RUN'||st==='NOT RUN')&&(!ca||(ca==='*'?r.rm.length:r.rm.some(m=>m.category===ca)))&&(!q||JSON.stringify(r).toLowerCase().includes(q)));
L.sort((a,b)=>so==='st'?(ord[a.st]??5)-(ord[b.st]??5)||a.id.localeCompare(b.id):String(a[so]).localeCompare(String(b[so]))||a.id.localeCompare(b.id));
$('count').textContent=`${{Math.min(limit,L.length)}} of ${{L.length}} rows`;$('more').style.display=L.length>limit?'':'none';
$('sc').tBodies[0].innerHTML=L.slice(0,limit).map(r=>`<tr><td><b>${{esc(r.id)}}</b></td><td>${{esc(r.app)}}<br><span class=mute>${{esc(r.area)}} · ${{esc(r.feature)}}</span></td><td><div style="white-space:pre-line">${{esc(r.wwt)}}</div><div class=rm><b>${{esc(r.pmw)}}</b><br><span class=mute>${{esc(r.pmy)}}</span></div></td><td>${{esc(r.type)}} · ${{esc(r.pri)}}<br><span class=mute>${{esc(r.tool)}}</span></td><td>${{esc(r.exp)}}</td><td>${{esc(r.act)}}</td>
<td class="st-${{r.st.replace(/ /g,'')}}"><b>${{esc(r.st)}}</b><br>${{esc(r.reason)}}</td><td><code>${{esc(r.commit)}}</code><br>${{esc(r.date)}}<br>${{esc(r.environment)}}</td>
<td>${{r.shots.map(s=>`<a href="${{esc(s[0])}}" target=_blank><img loading=lazy class=th src="${{esc(TH[s[1]])}}" alt="screenshot"></a>`).join(' ')||(r.ev?`<span class=mute>${{esc(r.ev)}}</span>`:'<span class=mute>none</span>')}}</td><td>${{esc(r.defect)}}</td>
<td>${{r.rm.map(m=>`<div class=rm><span class=pill>${{esc(m.category)}}</span><span class=pill>impact ${{esc(m.impact)}}</span><span class=pill>effort ${{esc(m.effort)}}</span><br>${{esc(m.remark)}}<br><i>→ ${{esc(m.suggestion)}}</i> ${{m.ev.map(s=>`<a href="${{esc(s)}}" target=_blank>evidence</a>`).join(' ')||`<span class=mute>${{esc(m.evidence)}}</span>`}} <span class=mute>· ${{esc(m.by)}}</span></div>`).join('')}}</td></tr>`).join('');}}
['q','fst','fapp','farea','ftype','ftool','fcat','fexec','sort'].forEach(i=>$(i).addEventListener('input',()=>{{limit=300;draw()}}));$('more').onclick=()=>{{limit+=300;draw()}};draw();
</script></body></html>"""


def render_xlsx(data, path: Path, root: Path):
    from openpyxl import Workbook
    from openpyxl.drawing.image import Image as XImage
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.worksheet.datavalidation import DataValidation
    from PIL import Image as PImage
    wb = Workbook(); s = data["summary"]
    bold = Font(bold=True); head = PatternFill("solid", fgColor="E4E7EC"); wrap = Alignment(wrap_text=True, vertical="top")

    def thumb(rel, width=150, height=115):
        im = PImage.open(root / rel).convert("RGB")
        im.thumbnail((width, height))
        b = io.BytesIO(); im.save(b, "PNG"); b.seek(0)
        x = XImage(b); x.width, x.height = im.width, im.height
        return x

    def sheet(title, cols, widths, rows):
        ws = wb.create_sheet(title); ws.append(cols)
        for c in ws[1]:
            c.font = bold; c.fill = head
        for row_number, r in enumerate(rows, start=2):
            ws.append(r)
            for column_number in range(1, len(cols) + 1):
                c = ws.cell(row_number, column_number)
                if isinstance(c.value, str):
                    c.data_type = "s"
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[ws.cell(1, i).column_letter].width = w
        for row in ws.iter_rows(min_row=2):
            for c in row:
                c.alignment = wrap
        ws.freeze_panes = "A2"; ws.auto_filter.ref = ws.dimensions
        return ws

    ws = wb.active; ws.title = "Executive summary"
    for line in [("Parent Plus QA Report",), ("Readiness", s["verdict"]), ("Preview tested", s["preview"]), ("Commits", ", ".join(s["commits"])),
                 ("Run dates", ", ".join(s["dates"])), ("Scenarios executed", f"{s['executed']} of {s['total']}"), ("Pass rate (PASS/(PASS+FAIL))", f"{s['pass_rate']}%"),
                 *[(f"Status {k}", v) for k, v in s["status"].items()], *[(f"Open defects {k}", v) for k, v in s["defects_by_sev"].items()],
                 *[(f"Remarks: {k}", v) for k, v in s["remarks_by_cat"]], *[(f"Remarks impact {k}", v) for k, v in s["remarks_by_impact"]],
                 ("UI PASS rows without screenshot", len(s["ui_pass_without_screenshot"])), (), ("Coverage by app", "Executed", "Total", "PASS"), *s["by_app"],
                 (), ("Coverage by area", "Executed", "Total", "PASS"), *s["by_area"],
                 (), ("Coverage by test type", "executed", "total", "PASS"), *s["by_type"]]:
        ws.append(list(line))
    ws["A1"].font = Font(bold=True, size=14); ws.column_dimensions["A"].width = 38; ws.column_dimensions["B"].width = 90

    cols = ["test_id", "app", "area", "feature", "test_type", "priority", "expected", "actual", "status", "commit", "date", "screenshot", "screenshot paths",
            "defect", "remark_category", "remark", "suggestion", "impact", "effort", "remark_evidence", "remark_by", "status_reason", "environment", "ai_tool", "what_we_test", "what_this_checks", "why_it_matters"]
    ordered = sorted(data["rows"], key=lambda r: ({"FAIL": 0, "BLOCKED": 1, "PASS": 2, "NOT APPLICABLE": 3}.get(r["tester_status"], 4), r["test_id"]))
    body = []
    for r in ordered:
        m = r["remarks"]; j = lambda k: "\n".join(x[k] for x in m)
        body.append([r["test_id"], r["app"], r.get("area", ""), r.get("feature", ""), r.get("test_type", ""), r.get("priority", ""), r.get("expected_result", ""),
                     r.get("actual_result", ""), r["tester_status"], r.get("commit_sha") or "", r.get("date", ""), "", "\n".join(r["screenshots"]) or r.get("tester_evidence", ""),
                     r.get("issue_id", ""), j("category"), j("remark"), j("suggestion"), j("impact"), j("effort"), j("evidence"), j("by"), r["status_reason"], r.get("environment", ""), r.get("tool", ""), r.get("what_we_test", ""), r.get("pm_what", ""), r.get("pm_why", "")])
    ws = sheet("Scenario results", cols, [30, 8, 14, 22, 16, 6, 40, 40, 12, 42, 11, 23, 40, 14, 20, 45, 40, 8, 8, 30, 14, 48, 36, 18, 50, 50, 45], body)
    dv = DataValidation(type="list", formula1='"' + ",".join(STATUSES) + '"', allow_blank=True); ws.add_data_validation(dv); dv.add(f"I2:I{ws.max_row}")
    dv2 = DataValidation(type="list", formula1='"' + ",".join(REMARK_CATS)+ '"', allow_blank=True); ws.add_data_validation(dv2); dv2.add(f"O2:O{ws.max_row}")
    dv3 = DataValidation(type="list", formula1='"High,Medium,Low"', allow_blank=True); ws.add_data_validation(dv3); dv3.add(f"R2:R{ws.max_row}")
    for i, r in enumerate(ordered, start=2):
        if r["screenshots"]:
            try:
                ws.add_image(thumb(r["screenshots"][0]), f"L{i}"); ws.row_dimensions[i].height = 90
            except Exception as exc:  # unreadable image: keep the path text, say so
                print(f"warning: image not embedded: {exc}")

    ws = sheet("Defect register", ["id", "severity", "app", "summary", "steps", "expected", "actual", "screenshot", "screenshot paths", "suspected file", "status", "owner", "retest / hosted", "linked scenarios", "area", "commit", "business_impact"],
               [14, 10, 10, 50, 40, 30, 30, 23, 40, 28, 28, 18, 26, 30, 26, 42, 45],
               [[d["id"], d["severity"], d["app"], d["summary"], d["steps"], d["expected"], d["actual"], "", "\n".join(d["screenshots"]), d["suspected_file"], d["status"], d["owner"], d["retest"], ", ".join(d["linked"]), d["area"], d["commit"], d["pm_impact"]] for d in data["defects"]])
    for i, d in enumerate(data["defects"], start=2):
        if d["screenshots"]:
            try:
                ws.add_image(thumb(d["screenshots"][0]), f"H{i}"); ws.row_dimensions[i].height = 90
            except Exception as exc:  # unreadable image: keep the path text, say so
                print(f"warning: image not embedded: {exc}")
    ws = sheet("Prototype parity", ["screen", "functional gaps", "visual gaps", "severity", "defect", "prototype / comparison", "app", "image paths"], [24, 60, 50, 14, 14, 50, 50, 40],
               [[p["screen"], p["functional"], p["visual"], p["severity"], p["defect"], "", "", "\n".join(p["screenshots"])] for p in data["parity"]])
    for i, p in enumerate(data["parity"], start=2):
        for column, screenshot in zip(("F", "G"), p["screenshots"]):
            try:
                ws.add_image(thumb(screenshot, 340, 250), f"{column}{i}")
                ws.row_dimensions[i].height = 200
            except Exception as exc:  # unreadable image: keep the path text
                print(f"warning: image not embedded: {exc}")
    sheet("By AI tool", ["AI tool", "current executed (PASS+FAIL)", "PASS", "FAIL", "BLOCKED", "NOT APPLICABLE", "remarks", "all results recorded (incl. superseded)", "run folders", "note"], [28, 12, 8, 8, 10, 10, 9, 14, 70, 50],
          [[t["tool"], t["executed"], t["PASS"], t["FAIL"], t["BLOCKED"], t["NOT APPLICABLE"], t["remarks"], t["recorded"], "\n".join(sorted({"/".join(f.split("/")[:3]) for f in t["folders"]})), t["note"]] for t in s["by_tool"]])
    sheet("Improvement list", ["#", "impact", "effort", "feature", "app", "category", "remark", "suggestion", "scenarios", "count", "by"], [5, 9, 9, 24, 8, 22, 55, 50, 40, 7, 14],
          [[i + 1, g["impact"], g["effort"], g["feature"], g["app"], g["category"], g["remark"], g["suggestion"], ", ".join(g["test_ids"]), g["count"], g["by"]] for i, g in enumerate(data["improvements"])])
    wb.save(path)


def generate(root, date=None, base_url=None, html_name="QA_Report.html", embed_thumbs=False, report_subdir=""):
    root = Path(root); date = date or dt.date.today().isoformat()
    out = root / "testing/results/reports" / date / report_subdir
    out.mkdir(parents=True, exist_ok=True)
    data = build(root)
    (out / html_name).write_text(render_html(data, out, root, base_url, date, embed_thumbs), encoding="utf-8")
    if not base_url:
        render_xlsx(data, out / "QA_Report.xlsx", root)
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", default=Path(__file__).resolve().parents[1])
    ap.add_argument("--date"); ap.add_argument("--base-url")
    ap.add_argument("--html-name", default="QA_Report.html")
    ap.add_argument("--report-subdir", default="", help="keep a same-day follow-up beside the earlier report")
    ap.add_argument("--embed-thumbs", action="store_true", help="inline JPEG thumbnails (for a published copy)")
    a = ap.parse_args()
    o = generate(a.root, a.date, a.base_url, a.html_name, a.embed_thumbs, a.report_subdir)
    s = build(Path(a.root))["summary"]
    print(f"Wrote {o}: {s['executed']}/{s['total']} executed, {s['status']}, UI PASS without screenshot: {len(s['ui_pass_without_screenshot'])}")
    print("Verdict:", s["verdict"])
