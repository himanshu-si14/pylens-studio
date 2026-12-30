"""Unit tests for packages/tracer/tracer.py execution tracing and AST flowchart builder."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "packages" / "tracer"))

import tracer  # noqa: E402


def test_expression_collapse_and_stdout():
    raw = tracer.run_traced_python("total = (5 + 9) * (15 - 7)\nprint(total)\n", [], True)
    res = json.loads(raw)
    assert res["ok"] is True
    assert res["stdout"].strip() == "112"
    assert len(res["steps"]) >= 2
    assert 1 in res["executedLines"]


def test_short_circuit_skip_detection():
    code = "x = 10\ny = 0\nsafe = (y != 0) and (x / y > 2)\nprint(safe)\n"
    res = json.loads(tracer.run_traced_python(code, [], True))
    assert res["ok"] is True
    assert res["stdout"].strip() == "False"
    assert any(step["skippedRanges"] for step in res["steps"])


def test_void_sort_none_trap():
    code = "nums = [3, 1, 2]\nres = nums.sort()\nprint(res)\n"
    res = json.loads(tracer.run_traced_python(code, [], True))
    assert res["ok"] is True
    assert res["stdout"].strip() == "None"
    assert any(
        any(e.get("voidNone") for e in s["expressions"])
        for s in res["steps"]
    )


def test_loop_matrix_and_aliasing():
    code = (
        "a = [1, 2]\n"
        "b = a\n"
        "b.append(3)\n"
        "total = 0\n"
        "for n in b:\n"
        "    total += n\n"
        "print(total)\n"
    )
    res = json.loads(tracer.run_traced_python(code, [], True))
    assert res["ok"] is True
    assert res["stdout"].strip() == "6"
    assert res["loopMatrix"], "Expected captured loop iterations"
    assert any(s["aliasingEvents"] for s in res["steps"]), "Expected aliasing pulse"


def test_sqlite_er_capture():
    code = (
        "import sqlite3\n"
        "conn = sqlite3.connect(':memory:')\n"
        "cur = conn.cursor()\n"
        "cur.execute('CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT)')\n"
        "cur.execute('INSERT INTO items (name) VALUES (?)', ('solar',))\n"
        "print('ok')\n"
    )
    res = json.loads(tracer.run_traced_python(code, [], True))
    assert res["ok"] is True
    snaps = [s["sqlSnapshot"] for s in res["steps"] if s.get("sqlSnapshot")]
    assert snaps and any(t["name"] == "items" for t in snaps[-1]["tables"])


def test_syntax_and_runtime_errors():
    syn = json.loads(tracer.run_traced_python("def broken(:\n    pass\n", [], True))
    assert syn["ok"] is False
    assert syn["error"]["type"] == "SyntaxError"

    rt = json.loads(tracer.run_traced_python("x = 1 / 0\n", [], True))
    assert rt["ok"] is False
    assert rt["error"]["type"] == "ZeroDivisionError"


def test_flowchart_branch_loop_func_try():
    code = (
        "def classify(n):\n"
        "    if n > 0:\n"
        "        return 'pos'\n"
        "    elif n < 0:\n"
        "        return 'neg'\n"
        "    else:\n"
        "        return 'zero'\n"
        "for x in [1, 0, -2]:\n"
        "    if x == 0:\n"
        "        continue\n"
        "    print(classify(x))\n"
        "try:\n"
        "    val = int('5')\n"
        "except ValueError:\n"
        "    val = 0\n"
    )
    fc = json.loads(tracer.build_flowchart(code))
    assert fc["ok"] is True
    kinds = {n["kind"] for n in fc["nodes"]}
    assert {"start", "end", "function", "decision", "return", "loop", "jump", "io"}.issubset(kinds)
    labels = {e["label"] for e in fc["edges"]}
    assert "True" in labels and "False" in labels and "Continue" in labels


def test_flowchart_rejects_syntax_error_honestly():
    fc = json.loads(tracer.build_flowchart("if x > 0\n    print(x)\n"))
    assert fc["ok"] is False
    assert fc["nodes"] == []
    assert fc["edges"] == []
    assert "SyntaxError" in fc["error"]
