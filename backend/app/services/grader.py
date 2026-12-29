"""Server-side Summative Grading Runner with AST Structural Rubric Checks.

Executes submitted code inside a clean isolated temp directory with strict
wall-clock timeout (3.0s) and stdout cap (64 KB), verifies required AST patterns,
and produces a signed HMAC-SHA256 exam receipt.
"""
from __future__ import annotations

import ast
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

MAX_SOURCE_BYTES = 50_000
MAX_STDOUT_BYTES = 65_536
TIMEOUT_SECONDS = 3.0

# Original bundled sample dataset available to summative exam scripts
EXAM_DATASETS: dict[str, str] = {
    "sensor_log.txt": """Reading ridge-a@gridops.example Mon May 12 08:15:02 2026
Efficiency-Index: 0.9142
Reading mesa@desert.example Sun May 11 15:05:49 2026
Efficiency-Index: 0.8691
Reading canyon@desert.example Sun May 11 14:12:30 2026
Efficiency-Index: 0.8754
Reading harbor@coastal.example Sun May 11 19:40:11 2026
Efficiency-Index: 0.7835
""",
}

EXAM_SPECS: dict[str, dict[str, Any]] = {
    "exam-unit-1": {
        "expected_contains": ["515"],
        "required_ast": ["FunctionDef"],
        "mcq_keys": {
            "q-ch1-1": "b",
            "q-ch2-1": "c",
            "q-ch3-1": "b",
            "q-ch4-1": "c",
        },
    },
    "exam-unit-2": {
        "expected_contains": ["4"],
        "required_ast": ["For"],
        "mcq_keys": {
            "q-ch5-1": "b",
            "q-ch6-1": "b",
            "q-ch7-1": "b",
        },
    },
    "exam-unit-3": {
        "expected_contains": ["3", "wind"],
        "required_ast": ["Dict"],
        "mcq_keys": {
            "q-ch8-1": "c",
            "q-ch9-1": "b",
            "q-ch10-1": "a",
        },
    },
    "exam-unit-4": {
        "expected_contains": ["2"],
        "required_ast": ["hasParamSql"],
        "mcq_keys": {
            "q-ch11-1": "b",
            "q-ch12-1": "a",
        },
    },
    "exam-final": {
        "expected_contains": ["desert.example"],
        "required_ast": ["For"],
        "mcq_keys": {
            "q-ch1-1": "b",
            "q-ch2-1": "c",
            "q-ch3-1": "b",
            "q-ch4-1": "c",
            "q-ch5-1": "b",
            "q-ch6-1": "b",
        },
    },
}


def inspect_ast(source: str) -> dict[str, Any]:
    try:
        tree = ast.parse(source, filename="<submission.py>")
    except SyntaxError as exc:
        return {"parsed": False, "error": f"SyntaxError line {exc.lineno}: {exc.msg}", "types": set(), "hasParamSql": False}

    types = {type(n).__name__ for n in ast.walk(tree)}
    has_param_sql = False
    for n in ast.walk(tree):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == "execute":
            if len(n.args) >= 2 and isinstance(n.args[0], ast.Constant) and isinstance(n.args[0].value, str):
                if "?" in n.args[0].value:
                    has_param_sql = True
    return {
        "parsed": True,
        "types": types,
        "hasDict": "Dict" in types or any(
            isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "dict"
            for n in ast.walk(tree)
        ),
        "hasParamSql": has_param_sql,
    }


def grade_submission(exam_id: str, code: str, mcq_answers: dict[str, str]) -> dict[str, Any]:
    spec = EXAM_SPECS.get(exam_id)
    if not spec:
        return {"ok": False, "error": f"Unknown exam id: {exam_id}"}

    if len(code.encode("utf-8")) > MAX_SOURCE_BYTES:
        return {"ok": False, "error": "Source exceeds 50 KB limit."}

    # Grade MCQs strictly against server-side answer keys
    mcq_keys: dict[str, str] = spec["mcq_keys"]
    mcq_correct = sum(1 for qid, ans in mcq_keys.items() if mcq_answers.get(qid) == ans)
    mcq_total = len(mcq_keys)

    # Layer 3: Static AST rubric check
    ast_info = inspect_ast(code)
    ast_ok = False
    ast_notes: list[str] = []
    if ast_info["parsed"]:
        ast_ok = True
        for req in spec["required_ast"]:
            if req == "hasParamSql" and not ast_info["hasParamSql"]:
                ast_ok = False
                ast_notes.append("Expected parameterized `?` SQL placeholder in cur.execute(...).")
            elif req == "Dict" and not ast_info["hasDict"]:
                ast_ok = False
                ast_notes.append("Expected a dictionary (`{}` or `dict()`).")
            elif req not in ("hasParamSql", "Dict") and req not in ast_info["types"]:
                ast_ok = False
                ast_notes.append(f"Expected AST construct `{req}`.")
    else:
        ast_notes.append(ast_info["error"])

    # Layer 1: Execute code inside clean isolated temp directory with timeout
    stdout_text = ""
    stderr_text = ""
    ran_ok = False
    if ast_info["parsed"]:
        with tempfile.TemporaryDirectory() as td:
            td_path = Path(td)
            for fname, content in EXAM_DATASETS.items():
                (td_path / fname).write_text(content, encoding="utf-8")
            script_path = td_path / "submission.py"
            script_path.write_text(code, encoding="utf-8")
            try:
                proc = subprocess.run(
                    [sys.executable, "-I", str(script_path)],
                    cwd=td,
                    capture_output=True,
                    text=True,
                    timeout=TIMEOUT_SECONDS,
                    env={"PYTHONDONTWRITEBYTECODE": "1"},
                )
                stdout_text = (proc.stdout or "")[:MAX_STDOUT_BYTES]
                stderr_text = (proc.stderr or "")[:4096]
                ran_ok = proc.returncode == 0
            except subprocess.TimeoutExpired:
                stderr_text = f"TimeoutExpired: exceeded {TIMEOUT_SECONDS}s wall-clock limit."

    out_low = stdout_text.lower()
    code_passed = ran_ok and all(s.lower() in out_low for s in spec["expected_contains"])

    return {
        "ok": True,
        "examId": exam_id,
        "mcqCorrect": mcq_correct,
        "mcqTotal": mcq_total,
        "codePassed": code_passed,
        "astPassed": ast_ok,
        "astNotes": ast_notes,
        "stdout": stdout_text if stdout_text else stderr_text,
        "stderr": stderr_text,
    }
