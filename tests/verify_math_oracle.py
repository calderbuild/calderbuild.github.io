#!/usr/bin/env python3
"""Independent check of the browser math cores (Python standard library only).

Re-implements Cohen's kappa, weighted kappa, and the AIAG-VDA 2019 Action
Priority table from their definitions, then compares them with the JavaScript
in assets/js/. Exits non-zero on any mismatch.
"""

from __future__ import annotations

import csv
import html
import io
import json
import re
import subprocess
import sys
from collections import Counter
from fractions import Fraction
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
TOLERANCE = 1e-9

NODE_PROGRAM = """
const pfmea = require(process.argv[1] + '/assets/js/pfmea-core.js');
const kappa = require(process.argv[1] + '/assets/js/kappa-core.js');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const ap = {};
for (let s = 1; s <= 10; s++)
  for (let o = 1; o <= 10; o++)
    for (let d = 1; d <= 10; d++)
      ap[[s, o, d]] = pfmea.lookupActionPriority(s, o, d).ap;
const pick = (r) => ({ n: r.n, kappa: r.kappa, linear: r.linearKappa, quadratic: r.quadraticKappa,
  po: r.po, pe: r.pe, withinOne: r.withinOne, degenerate: r.degenerate });
const presets = {};
for (const p of kappa.PRESETS) {
  const r = kappa.analyze(p.csv);
  presets[p.id] = { csv: p.csv, overall: pick(r.overall),
    dimensions: Object.fromEntries(r.dimensions.map((d) => [d.dimension, pick(d)])) };
}
const vectors = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, pick(kappa.computeAgreement(v))]));
process.stdout.write(JSON.stringify({ ap, presets, vectors }));
"""


def expected_ap(s: int, o: int, d: int) -> str:
    """Rows are keyed by inclusive bands; letters follow detection 7-10, 5-6, 2-4, 1."""
    table = {
        (9, 10): {(8, 10): "HHHH", (6, 7): "HHHH", (4, 5): "HHHM", (2, 3): "HMLL", (1, 1): "LLLL"},
        (7, 8): {(8, 10): "HHHH", (6, 7): "HHHM", (4, 5): "HMMM", (2, 3): "MMLL", (1, 1): "LLLL"},
        (4, 6): {(8, 10): "HHMM", (6, 7): "MMML", (4, 5): "MLLL", (2, 3): "LLLL", (1, 1): "LLLL"},
        (2, 3): {(8, 10): "MMLL", (6, 7): "LLLL", (4, 5): "LLLL", (2, 3): "LLLL", (1, 1): "LLLL"},
        (1, 1): {(1, 10): "LLLL"},
    }
    detection = ((7, 10), (5, 6), (2, 4), (1, 1))
    rows = [row for (low, high), row in table.items() if low <= s <= high]
    letters = [text for (low, high), text in rows[0].items() if low <= o <= high]
    column = [i for i, (low, high) in enumerate(detection) if low <= d <= high]
    assert len(rows) == len(letters) == len(column) == 1, (s, o, d)
    return letters[0][column[0]]


def kappa(pairs: list[tuple], power: int | None, levels: list | None = None) -> float | None:
    """kappa = 1 - observed disagreement / expected disagreement, in exact fractions.

    power None: any mismatch costs 1. Otherwise the cost is rank distance ** power.
    """
    ranks = {label: i for i, label in enumerate(levels or sorted({x for pair in pairs for x in pair}))}

    def cost(a: object, b: object) -> int:
        return int(a != b) if power is None else abs(ranks[a] - ranks[b]) ** power

    n = len(pairs)
    humans = Counter(h for h, _ in pairs)
    judges = Counter(l for _, l in pairs)
    observed = Fraction(sum(cost(h, l) for h, l in pairs), n)
    expected = Fraction(sum(cost(h, l) * ch * cl for h, ch in humans.items() for l, cl in judges.items()), n * n)
    return None if expected == 0 else float(1 - observed / expected)


def oracle(pairs: list[tuple], levels: list | None = None) -> dict:
    numeric = all(isinstance(x, (int, float)) for pair in pairs for x in pair)
    n = len(pairs)
    humans = Counter(h for h, _ in pairs)
    judges = Counter(l for _, l in pairs)
    unweighted = kappa(pairs, None)
    return {
        "n": n,
        "kappa": unweighted,
        "linear": kappa(pairs, 1, levels) if numeric else None,
        "quadratic": kappa(pairs, 2, levels) if numeric else None,
        "po": sum(h == l for h, l in pairs) / n,
        "pe": sum(humans[x] * judges[x] for x in humans) / n**2,
        "withinOne": sum(abs(h - l) <= 1 for h, l in pairs) / n if numeric else None,
        "degenerate": unweighted is None,
    }


def compare(name: str, actual: dict, expected: dict) -> list[str]:
    problems = []
    for key, want in expected.items():
        got = actual[key]
        if want is None or isinstance(want, bool):
            same = got is want
        else:
            same = got is not None and abs(got - want) <= TOLERANCE
        if not same:
            problems.append(f"{name}.{key}: js={got!r} python={want!r}")
    return problems


def preset_pairs(text: str) -> list[tuple[str, tuple]]:
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        if row["human"] == "":
            continue
        values = (row["human"], row["llm"])
        if all(re.fullmatch(r"\d+", v) for v in values):
            values = (int(values[0]), int(values[1]))
        rows.append((row.get("dimension") or "", values))
    return rows


def check_page_snippet() -> list[str]:
    """Run the Python snippet published on /tools/pfmea-ap/ over all 1,000 inputs."""
    page = (REPO / "tools/pfmea-ap.html").read_text(encoding="utf-8")
    match = re.search(r"<code data-reference-snippet>(.*?)</code>", page, re.S)
    if not match:
        return ["page snippet not found"]
    scope: dict = {}
    exec(html.unescape(match.group(1)), scope)
    lookup = scope["lookup_action_priority"]
    problems = [
        f"snippet S{s} O{o} D{d}"
        for s in range(1, 11) for o in range(1, 11) for d in range(1, 11)
        if lookup(s, o, d) != expected_ap(s, o, d)
    ]
    for bad in (0, 11, 1.5, True, "5"):
        try:
            lookup(bad, 5, 5)
            problems.append(f"snippet accepted {bad!r}")
        except ValueError:
            pass
    return problems


def main() -> int:
    vectors = {
        "degenerate_single_category": [(5, 5)] * 7,
        "binary_imbalanced": [(1, 1)] * 90 + [(1, 0)] * 5 + [(0, 1)] * 4 + [(0, 0)],
        "nominal_text": [("pass", "pass")] * 11 + [("pass", "fail")] * 3 + [("fail", "pass")] * 2 + [("error", "fail")],
        "ordinal_five_point": [(1, 2), (2, 2), (3, 5), (4, 4), (5, 3), (5, 5), (1, 1), (2, 4), (3, 3), (4, 5), (2, 1)],
        "ordinal_reversed": [(1, 5), (2, 4), (3, 3), (4, 2), (5, 1)],
        "constant_judge": [(3, 5), (4, 5), (5, 5), (5, 5)],
        "half_points": [(1.5, 2), (2, 2), (2.5, 3.5), (3.5, 3.5), (3, 1.5)],
        "single_pair": [(4, 5)],
    }
    run = subprocess.run(
        ["node", "-e", NODE_PROGRAM, str(REPO)],
        input=json.dumps(vectors), capture_output=True, text=True, timeout=60,
    )
    if run.returncode != 0:
        print(run.stderr, file=sys.stderr)
        return 1
    js = json.loads(run.stdout)

    problems = [
        f"AP S{s} O{o} D{d}: js={js['ap'].get(f'{s},{o},{d}')} python={expected_ap(s, o, d)}"
        for s in range(1, 11) for o in range(1, 11) for d in range(1, 11)
        if js["ap"].get(f"{s},{o},{d}") != expected_ap(s, o, d)
    ]
    print(f"AP table: {1000 - len(problems)}/1000 cells match (JS values returned: {len(js['ap'])})")

    checked = 0
    for name, pairs in vectors.items():
        problems += compare(name, js["vectors"][name], oracle(pairs))
        checked += 1
    for name, data in js["presets"].items():
        rows = preset_pairs(data["csv"])
        everything = [pair for _, pair in rows]
        levels = sorted({x for pair in everything for x in pair})
        problems += compare(name, data["overall"], oracle(everything))
        checked += 1
        for dimension, actual in data["dimensions"].items():
            subset = [pair for dim, pair in rows if dim == dimension]
            problems += compare(f"{name}/{dimension}", actual, oracle(subset, levels))
            checked += 1
    print(f"Kappa vectors: {checked} compared on 8 fields each, tolerance {TOLERANCE}")

    snippet_problems = check_page_snippet()
    problems += snippet_problems
    print(f"Published Python snippet: {'FAIL' if snippet_problems else '1000/1000 cells match'}")

    for problem in problems:
        print(f"MISMATCH: {problem}")
    print("RESULT: FAIL" if problems else "RESULT: PASS")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
