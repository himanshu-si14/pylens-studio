"""Server-side Summative Assessment Validator with Safe AST Audit.

SECURITY: Untrusted user-submitted Python code is NEVER executed on the API host
process (fixes BUG-001 / P0 RCE). Instead, this module performs:
  1. Private server-side MCQ grading against EXAM_SPECS answer keys.
  2. Static AST structural rubric checks & dangerous-import/call safety audit.
  3. Validation of client Pyodide 314 execution proof when supplied, transparently
     tagged with `executionMode = "client-pyodide+server-ast"` (`serverExecuted = False`).
"""
from __future__ import annotations

import ast
from typing import Any

MAX_SOURCE_BYTES = 50_000
MAX_STDOUT_PREVIEW = 4_000

FORBIDDEN_IMPORTS = {
    "os",
    "sys",
    "subprocess",
    "socket",
    "shutil",
    "ctypes",
    "multiprocessing",
    "threading",
    "signal",
    "urllib",
    "http",
    "ftplib",
    "pathlib",
    "importlib",
}

FORBIDDEN_CALLS = {"eval", "exec", "__import__", "compile", "system", "popen"}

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
        return {
            "parsed": False,
            "error": f"SyntaxError line {exc.lineno}: {exc.msg}",
            "types": set(),
            "hasDict": False,
            "hasParamSql": False,
            "safetyFlags": [],
        }

    types = {type(n).__name__ for n in ast.walk(tree)}
    has_param_sql = False
    safety_flags: list[str] = []

    for n in ast.walk(tree):
        if isinstance(n, ast.Import):
            for alias in n.names:
                root = alias.name.split(".", 1)[0]
                if root in FORBIDDEN_IMPORTS:
                    safety_flags.append(f"Disallowed module import `{root}` on line {n.lineno}.")
        elif isinstance(n, ast.ImportFrom) and n.module:
            root = n.module.split(".", 1)[0]
            if root in FORBIDDEN_IMPORTS:
                safety_flags.append(f"Disallowed import from `{root}` on line {n.lineno}.")
        elif isinstance(n, ast.Call):
            if isinstance(n.func, ast.Name) and n.func.id in FORBIDDEN_CALLS:
                safety_flags.append(f"Disallowed call `{n.func.id}()` on line {n.lineno}.")
            elif isinstance(n.func, ast.Attribute) and n.func.attr in ("system", "popen"):
                safety_flags.append(f"Disallowed attribute call `.{n.func.attr}()` on line {n.lineno}.")
            if isinstance(n.func, ast.Attribute) and n.func.attr == "execute":
                if len(n.args) >= 2 and isinstance(n.args[0], ast.Constant) and isinstance(n.args[0].value, str):
                    if "?" in n.args[0].value:
                        has_param_sql = True

    return {
        "parsed": True,
        "types": types,
        "hasDict": "Dict" in types
        or any(
            isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "dict"
            for n in ast.walk(tree)
        ),
        "hasParamSql": has_param_sql,
        "safetyFlags": safety_flags,
    }


def grade_submission(
    exam_id: str,
    code: str,
    mcq_answers: dict[str, str],
    client_stdout: str | None = None,
    client_ok: bool | None = None,
) -> dict[str, Any]:
    spec = EXAM_SPECS.get(exam_id)
    if not spec:
        return {"ok": False, "error": f"Unknown exam id: {exam_id}"}

    if len(code.encode("utf-8")) > MAX_SOURCE_BYTES:
        return {"ok": False, "error": "Source exceeds 50 KB limit."}

    # 1. Server-side MCQ grading against private answer keys
    mcq_keys: dict[str, str] = spec["mcq_keys"]
    mcq_correct = sum(1 for qid, ans in mcq_keys.items() if mcq_answers.get(qid) == ans)
    mcq_total = len(mcq_keys)

    # 2. Static AST structural rubric & safety audit (never executes untrusted Python on host)
    ast_info = inspect_ast(code)
    ast_ok = False
    ast_notes: list[str] = []
    if ast_info["parsed"]:
        ast_ok = True
        for flag in ast_info["safetyFlags"]:
            ast_ok = False
            ast_notes.append(flag)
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

    # 3. Validate client Pyodide output (honestly disclosed as non-server-executed)
    has_client_proof = client_stdout is not None and client_ok is not None
    stdout_preview = (client_stdout or "")[:MAX_STDOUT_PREVIEW]
    out_low = stdout_preview.lower()
    expected_ok = all(s.lower() in out_low for s in spec["expected_contains"])

    if has_client_proof:
        execution_mode = "client-pyodide+server-ast"
        code_passed = bool(client_ok) and ast_info["parsed"] and not ast_info["safetyFlags"] and expected_ok
        if not expected_ok and client_ok:
            ast_notes.append(f"Expected output containing: {', '.join(spec['expected_contains'])}.")
    else:
        execution_mode = "server-ast-only"
        code_passed = False
        ast_notes.append(
            "Untrusted server-side execution is disabled for security. Run in Pyodide 314 in the browser to include execution output."
        )

    return {
        "ok": True,
        "examId": exam_id,
        "mcqCorrect": mcq_correct,
        "mcqTotal": mcq_total,
        "codePassed": code_passed,
        "astPassed": ast_ok,
        "astNotes": ast_notes,
        "stdout": stdout_preview,
        "stderr": "",
        "serverExecuted": False,
        "executionMode": execution_mode,
    }
