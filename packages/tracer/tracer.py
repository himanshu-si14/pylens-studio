import ast
import builtins
import io
import json
import sqlite3
import sys
import time
import traceback

_MAX_STEPS = 2000
_MAX_HEAP_ITEMS = 14
_MAX_SQL_ROWS = 24
_VOID_METHODS = {"sort", "append", "extend", "insert", "remove", "reverse", "clear", "update"}


def _type_tag(val):
    if val is None:
        return "NoneType"
    if isinstance(val, bool):
        return "bool"
    if isinstance(val, int):
        return "int"
    if isinstance(val, float):
        return "float"
    if isinstance(val, str):
        return "str"
    if isinstance(val, list):
        return "list"
    if isinstance(val, dict):
        return "dict"
    if isinstance(val, tuple):
        return "tuple"
    if isinstance(val, set):
        return "set"
    if callable(val):
        return "function"
    if isinstance(val, io.IOBase) or hasattr(val, "_pylens_file"):
        return "file"
    return "object"


def _safe_repr(val, max_len=64):
    if isinstance(val, str):
        r = repr(val)
    elif hasattr(val, "_pylens_file"):
        return f"<file '{val.name}' line {val._cursor_line}/{val._total_lines}>"
    elif callable(val) and getattr(val, "__name__", None):
        return f"<fn {val.__name__}>"
    else:
        try:
            r = repr(val)
        except Exception:
            r = f"<{type(val).__name__}>"
    if len(r) > max_len:
        return r[: max_len - 1] + "…"
    return r


def _is_internal_name(name):
    return (
        name.startswith("__pl_")
        or name.startswith("__")
        or name in ("_pylens_sqlite", "_pylens_open", "_pylens_input")
    )


def _extract_source_segment(lines, node):
    try:
        l1 = node.lineno - 1
        l2 = node.end_lineno - 1
        if l1 == l2 and 0 <= l1 < len(lines):
            return lines[l1][node.col_offset : node.end_col_offset]
        if 0 <= l1 < len(lines):
            return lines[l1][node.col_offset :].strip() + "…"
    except Exception:
        pass
    return ast.unparse(node)[:48] if hasattr(ast, "unparse") else ""


class _ExpressionRewriter(ast.NodeTransformer):
    """Semantic-preserving AST rewriter for Lens A intra-line collapse & short-circuit dimming."""

    def __init__(self, source_lines):
        self.lines = source_lines
        self._id_counter = 0

    def _next_id(self):
        self._id_counter += 1
        return f"e{self._id_counter}"

    def _span(self, node):
        return (
            ast.Constant(self._next_id()),
            ast.Constant(getattr(node, "lineno", 1)),
            ast.Constant(getattr(node, "col_offset", 0)),
            ast.Constant(getattr(node, "end_col_offset", 0)),
            ast.Constant(_extract_source_segment(self.lines, node)),
        )

    def _wrap_eval(self, node, original_node, void_check=False):
        eid, ln, c1, c2, seg = self._span(original_node)
        call = ast.Call(
            func=ast.Name(id="__pl_eval", ctx=ast.Load()),
            args=[eid, ln, c1, c2, seg, node, ast.Constant(void_check)],
            keywords=[],
        )
        return ast.copy_location(call, original_node)

    def visit_JoinedStr(self, node):
        # Leave f-strings intact to avoid breaking format specs / debug expressions
        return node

    def visit_FunctionDef(self, node):
        # Visit body statements only (skip annotations/decorators to keep signatures clean)
        node.body = [self.visit(s) for s in node.body]
        return node

    def visit_AsyncFunctionDef(self, node):
        node.body = [self.visit(s) for s in node.body]
        return node

    def visit_Lambda(self, node):
        return node

    def visit_ListComp(self, node):
        return node

    def visit_DictComp(self, node):
        return node

    def visit_SetComp(self, node):
        return node

    def visit_GeneratorExp(self, node):
        return node

    def visit_BinOp(self, node):
        orig_seg_node = ast.copy_location(ast.Pass(), node)
        orig_seg_node.end_lineno = getattr(node, "end_lineno", node.lineno)
        orig_seg_node.end_col_offset = getattr(node, "end_col_offset", node.col_offset)
        orig = node
        seg = _extract_source_segment(self.lines, orig)
        new_node = self.generic_visit(node)
        call = ast.Call(
            func=ast.Name(id="__pl_eval", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(orig, "lineno", 1)),
                ast.Constant(getattr(orig, "col_offset", 0)),
                ast.Constant(getattr(orig, "end_col_offset", 0)),
                ast.Constant(seg),
                new_node,
                ast.Constant(False),
            ],
            keywords=[],
        )
        return ast.copy_location(call, orig)

    def visit_UnaryOp(self, node):
        seg = _extract_source_segment(self.lines, node)
        new_node = self.generic_visit(node)
        call = ast.Call(
            func=ast.Name(id="__pl_eval", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(node, "lineno", 1)),
                ast.Constant(getattr(node, "col_offset", 0)),
                ast.Constant(getattr(node, "end_col_offset", 0)),
                ast.Constant(seg),
                new_node,
                ast.Constant(False),
            ],
            keywords=[],
        )
        return ast.copy_location(call, node)

    def visit_BoolOp(self, node):
        # Short-circuiting BoolOp: record skipped operand spans without evaluating them!
        op_kind = "and" if isinstance(node.op, ast.And) else "or"
        items = []
        for val in node.values:
            v_seg = _extract_source_segment(self.lines, val)
            v_ln = getattr(val, "lineno", 1)
            v_c1 = getattr(val, "col_offset", 0)
            v_c2 = getattr(val, "end_col_offset", 0)
            visited_val = self.visit(val)
            thunk = ast.Lambda(
                args=ast.arguments(
                    posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]
                ),
                body=visited_val,
            )
            items.append(
                ast.Tuple(
                    elts=[
                        ast.Constant(v_ln),
                        ast.Constant(v_c1),
                        ast.Constant(v_c2),
                        ast.Constant(v_seg),
                        thunk,
                    ],
                    ctx=ast.Load(),
                )
            )
        seg = _extract_source_segment(self.lines, node)
        call = ast.Call(
            func=ast.Name(id="__pl_bool", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(node, "lineno", 1)),
                ast.Constant(getattr(node, "col_offset", 0)),
                ast.Constant(getattr(node, "end_col_offset", 0)),
                ast.Constant(seg),
                ast.Constant(op_kind),
                ast.List(elts=items, ctx=ast.Load()),
            ],
            keywords=[],
        )
        return ast.copy_location(call, node)

    def visit_Compare(self, node):
        # Desugar single and chained comparisons preserving single-eval and short-circuiting
        seg = _extract_source_segment(self.lines, node)
        left_thunk = ast.Lambda(
            args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]),
            body=self.visit(node.left),
        )
        pairs = []
        for op, comp in zip(node.ops, node.comparators):
            op_name = type(op).__name__
            c_seg = _extract_source_segment(self.lines, comp)
            c_ln = getattr(comp, "lineno", 1)
            c_c1 = getattr(comp, "col_offset", 0)
            c_c2 = getattr(comp, "end_col_offset", 0)
            c_thunk = ast.Lambda(
                args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]),
                body=self.visit(comp),
            )
            pairs.append(
                ast.Tuple(
                    elts=[
                        ast.Constant(op_name),
                        ast.Constant(c_ln),
                        ast.Constant(c_c1),
                        ast.Constant(c_c2),
                        ast.Constant(c_seg),
                        c_thunk,
                    ],
                    ctx=ast.Load(),
                )
            )
        call = ast.Call(
            func=ast.Name(id="__pl_compare", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(node, "lineno", 1)),
                ast.Constant(getattr(node, "col_offset", 0)),
                ast.Constant(getattr(node, "end_col_offset", 0)),
                ast.Constant(seg),
                left_thunk,
                ast.List(elts=pairs, ctx=ast.Load()),
            ],
            keywords=[],
        )
        return ast.copy_location(call, node)

    def visit_Call(self, node):
        # Avoid wrapping super() or keyword-only edge cases incorrectly; keep args visited
        seg = _extract_source_segment(self.lines, node)
        is_void_method = (
            isinstance(node.func, ast.Attribute) and node.func.attr in _VOID_METHODS
        )
        # Skip wrapping open/print calls directly for voidNone noise
        is_builtin_void = isinstance(node.func, ast.Name) and node.func.id == "print"
        if isinstance(node.func, ast.Name) and node.func.id == "super":
            return self.generic_visit(node)
        new_node = self.generic_visit(node)
        if is_builtin_void:
            return new_node
        call = ast.Call(
            func=ast.Name(id="__pl_eval", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(node, "lineno", 1)),
                ast.Constant(getattr(node, "col_offset", 0)),
                ast.Constant(getattr(node, "end_col_offset", 0)),
                ast.Constant(seg),
                new_node,
                ast.Constant(is_void_method),
            ],
            keywords=[],
        )
        return ast.copy_location(call, node)

    def visit_Subscript(self, node):
        if not isinstance(node.ctx, ast.Load):
            return node
        seg = _extract_source_segment(self.lines, node)
        new_node = self.generic_visit(node)
        call = ast.Call(
            func=ast.Name(id="__pl_eval", ctx=ast.Load()),
            args=[
                ast.Constant(self._next_id()),
                ast.Constant(getattr(node, "lineno", 1)),
                ast.Constant(getattr(node, "col_offset", 0)),
                ast.Constant(getattr(node, "end_col_offset", 0)),
                ast.Constant(seg),
                new_node,
                ast.Constant(False),
            ],
            keywords=[],
        )
        return ast.copy_location(call, node)


def _compare_op(op_name, a, b):
    if op_name == "Eq":
        return a == b
    if op_name == "NotEq":
        return a != b
    if op_name == "Lt":
        return a < b
    if op_name == "LtE":
        return a <= b
    if op_name == "Gt":
        return a > b
    if op_name == "GtE":
        return a >= b
    if op_name == "Is":
        return a is b
    if op_name == "IsNot":
        return a is not b
    if op_name == "In":
        return a in b
    if op_name == "NotIn":
        return a not in b
    raise ValueError(f"Unsupported op {op_name}")


def _collect_code_objects(code_obj, acc):
    acc.append(code_obj)
    for c in code_obj.co_consts:
        if hasattr(c, "co_code") and hasattr(c, "co_name"):
            if not c.co_name.startswith("<lambda>"):
                _collect_code_objects(c, acc)


def _collect_loops(tree):
    loops = []
    for node in ast.walk(tree):
        if isinstance(node, (ast.For, ast.While)):
            end_line = getattr(node, "end_lineno", node.lineno)
            loops.append((node.lineno, end_line))
    loops.sort()
    return loops


def _ast_summary(tree):
    types = sorted({type(n).__name__ for n in ast.walk(tree)})
    has_param_sql = False
    for n in ast.walk(tree):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr == "execute":
            if len(n.args) >= 2 and isinstance(n.args[0], ast.Constant) and isinstance(n.args[0].value, str):
                if "?" in n.args[0].value:
                    has_param_sql = True
    return {
        "hasTry": "Try" in types,
        "hasDef": "FunctionDef" in types,
        "hasFor": "For" in types,
        "hasWhile": "While" in types,
        "hasDict": "Dict" in types or any(
            isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "dict"
            for n in ast.walk(tree)
        ),
        "hasListComp": "ListComp" in types,
        "hasParamSql": has_param_sql,
        "nodeTypes": types[:60],
    }


def _trace_file_proxy(real_open, on_file_event):
    class _TrackedFile:
        _pylens_file = True

        def __init__(self, f, name, mode):
            self._f = f
            self.name = str(name)
            self.mode = mode
            self._cursor_line = 0
            self._bytes_read = 0
            try:
                pos = f.tell()
                content = f.read()
                f.seek(pos)
                self._total_lines = len(content.splitlines())
                self._total_bytes = len(content.encode("utf-8", errors="replace"))
            except Exception:
                self._total_lines = 0
                self._total_bytes = 0

        def _emit(self, method, preview, ram_mode):
            on_file_event(
                {
                    "filename": self.name,
                    "mode": self.mode,
                    "method": method,
                    "cursorLine": self._cursor_line,
                    "totalLines": max(self._total_lines, self._cursor_line),
                    "linePreview": preview[:120],
                    "bytesRead": self._bytes_read,
                    "totalBytes": max(self._total_bytes, self._bytes_read),
                    "ramMode": ram_mode,
                }
            )

        def __iter__(self):
            return self

        def __next__(self):
            line = self._f.readline()
            if not line:
                raise StopIteration
            self._cursor_line += 1
            self._bytes_read += len(line.encode("utf-8", errors="replace"))
            self._emit("for line in f", line, "stream-O1")
            return line

        def readline(self, *args, **kwargs):
            line = self._f.readline(*args, **kwargs)
            if line:
                self._cursor_line += 1
                self._bytes_read += len(line.encode("utf-8", errors="replace"))
                self._emit("readline()", line, "stream-O1")
            return line

        def read(self, *args, **kwargs):
            data = self._f.read(*args, **kwargs)
            if isinstance(data, str):
                self._cursor_line = self._total_lines
                self._bytes_read += len(data.encode("utf-8", errors="replace"))
                self._emit("read()", data[:120], "buffer-all")
            return data

        def readlines(self, *args, **kwargs):
            lines = self._f.readlines(*args, **kwargs)
            self._cursor_line = len(lines)
            joined = "".join(lines)
            self._bytes_read += len(joined.encode("utf-8", errors="replace"))
            self._emit("readlines()", lines[0] if lines else "", "buffer-all")
            return lines

        def write(self, *args, **kwargs):
            return self._f.write(*args, **kwargs)

        def close(self):
            return self._f.close()

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return self._f.close()

        def __getattr__(self, item):
            return getattr(self._f, item)

    def wrapped_open(file, mode="r", *args, **kwargs):
        f = real_open(file, mode, *args, **kwargs)
        if "b" in mode:
            return f
        if "r" in mode or "+" in mode:
            return _TrackedFile(f, file, mode)
        return f

    return wrapped_open


def _introspect_sqlite(conn, last_query, prev_tables):
    tables = []
    fk_enabled = False
    try:
        row = conn.execute("PRAGMA foreign_keys").fetchone()
        fk_enabled = bool(row and row[0] == 1)
    except Exception:
        pass

    prev_map = {t["name"]: t for t in (prev_tables or [])}
    try:
        tbl_rows = conn.execute(
            "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        ).fetchall()
    except Exception:
        return {"lastQuery": last_query, "foreignKeysEnabled": fk_enabled, "tables": []}

    q_upper = (last_query or "").strip().upper()
    join_hint = None
    if "JOIN " in q_upper and " ON " in q_upper:
        join_hint = last_query.strip()[:140]

    for tbl_name, tbl_sql in tbl_rows:
        cols = []
        sql_up = (tbl_sql or "").upper()
        try:
            for c in conn.execute(f'PRAGMA table_info("{tbl_name}")').fetchall():
                cname = c[1]
                unique = f"{cname.upper()} " in sql_up and "UNIQUE" in sql_up.split(f"{cname.upper()}")[1][:48]
                cols.append(
                    {
                        "name": cname,
                        "type": c[2] or "ANY",
                        "pk": bool(c[5]),
                        "notNull": bool(c[3]),
                        "unique": unique,
                    }
                )
        except Exception:
            pass

        fks = []
        try:
            for fk in conn.execute(f'PRAGMA foreign_key_list("{tbl_name}")').fetchall():
                fks.append({"fromCol": fk[3], "toTable": fk[2], "toCol": fk[4]})
        except Exception:
            pass

        rows = []
        try:
            cur = conn.execute(f'SELECT * FROM "{tbl_name}" LIMIT {_MAX_SQL_ROWS}')
            col_names = [d[0] for d in cur.description] if cur.description else []
            for r in cur.fetchall():
                rows.append(
                    {col_names[i]: (r[i] if isinstance(r[i], (int, float, type(None))) else str(r[i])) for i in range(len(col_names))}
                )
        except Exception:
            pass

        last_diff = None
        old_t = prev_map.get(tbl_name)
        if old_t is None:
            last_diff = {"op": "CREATE", "summary": f"Table {tbl_name} created"}
        elif len(rows) > len(old_t["rows"]):
            last_diff = {
                "op": "INSERT",
                "summary": f"+{len(rows) - len(old_t['rows'])} row(s)",
                "rowIndex": len(rows) - 1,
            }
        elif len(rows) < len(old_t["rows"]):
            last_diff = {"op": "DELETE", "summary": f"-{len(old_t['rows']) - len(rows)} row(s)"}
        elif rows != old_t["rows"]:
            changed_idx = 0
            for i in range(len(rows)):
                if rows[i] != old_t["rows"][i]:
                    changed_idx = i
                    break
            last_diff = {"op": "UPDATE", "summary": f"Row {changed_idx + 1} updated", "rowIndex": changed_idx}

        tables.append(
            {
                "name": tbl_name,
                "columns": cols,
                "foreignKeys": fks,
                "rows": rows,
                "lastDiff": last_diff,
            }
        )

    return {
        "lastQuery": last_query,
        "foreignKeysEnabled": fk_enabled,
        "tables": tables,
        "joinHint": join_hint,
    }


_INTERACTIVE_INPUT_CB = None


def set_interactive_input_handler(cb):
    """Register a synchronous JS/host callback returning dict/str/None.

    Expected return contract:
      - {"action": "value", "value": "<str>"}  -> resume with raw string
      - {"action": "eof"}                      -> raise EOFError (genuine EOF)
      - {"action": "cancel"}                   -> raise KeyboardInterrupt (execution stopped)
      - str                                    -> convenience resume with raw string (tests)
      - None                                   -> raise EOFError (cancelled/EOF)
    """
    global _INTERACTIVE_INPUT_CB
    _INTERACTIVE_INPUT_CB = cb


def run_traced_python(source, stdin_lines=None, enable_ast_rewrite=True):
    t0 = time.perf_counter()
    source_lines = source.splitlines()
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()

    stdin_queue = list(stdin_lines or [])
    stdin_idx = 0
    input_seq = 0

    def _custom_input(prompt=""):
        nonlocal stdin_idx, input_seq
        prompt_str = str(prompt) if prompt is not None and prompt != "" else ""
        stdout_before_prompt = stdout_buf.getvalue()
        if prompt_str:
            stdout_buf.write(prompt_str)
        if stdin_idx < len(stdin_queue):
            val = stdin_queue[stdin_idx]
            stdin_idx += 1
            stdout_buf.write(str(val) + "\n")
            return str(val)
        if _INTERACTIVE_INPUT_CB is not None:
            input_seq += 1
            # Capture caller line number inside <learner.py> for debugger pause sync
            call_line = None
            try:
                f = sys._getframe(1)
                while f is not None:
                    if f.f_code.co_filename == "<learner.py>":
                        call_line = f.f_lineno
                        break
                    f = f.f_back
            except Exception:
                call_line = None

            resp = _INTERACTIVE_INPUT_CB(prompt_str, stdout_before_prompt, call_line, input_seq)
            if isinstance(resp, dict):
                action = resp.get("action")
                if action == "cancel":
                    raise KeyboardInterrupt("Execution stopped while waiting for input().")
                if action == "eof":
                    raise EOFError("EOF when reading a line")
                val_str = str(resp.get("value", ""))
            elif resp is None:
                raise EOFError("EOF when reading a line")
            else:
                val_str = str(resp)
            stdout_buf.write(val_str + "\n")
            return val_str
        raise EOFError(
            "EOF when reading input() — add lines in the Stdin Queue below the editor before running."
        )

    # Shared runtime state during execution
    pending_exprs = []
    pending_skips = []
    latest_file_event = [None]
    latest_sql_snapshot = [None]
    active_sql_conns = []
    steps = []
    executed_lines = set()
    truncated = [False]
    total_step_count = [0]
    prev_heap_sigs = {}
    prev_frame_vars = {}
    prev_sql_tables = []

    # Parse AST for loops, summary, and optional expression rewriting
    try:
        raw_tree = ast.parse(source, filename="<learner.py>")
        loops = _collect_loops(raw_tree)
        ast_sum = _ast_summary(raw_tree)
    except SyntaxError as exc:
        tb_text = "".join(traceback.format_exception_only(type(exc), exc))
        # Format authentic CPython traceback header
        line_str = source_lines[exc.lineno - 1] if exc.lineno and 0 < exc.lineno <= len(source_lines) else ""
        caret = (" " * max(0, (exc.offset or 1) - 1) + "^") if line_str else ""
        full_tb = (
            f'  File "<learner.py>", line {exc.lineno or 1}\n'
            + (f"    {line_str}\n    {caret}\n" if line_str else "")
            + tb_text
        )
        return json.dumps(
            {
                "ok": False,
                "engine": "pyodide-314",
                "pythonVersion": sys.version.split()[0],
                "durationMs": round((time.perf_counter() - t0) * 1000, 1),
                "stdout": "",
                "stderr": full_tb,
                "steps": [],
                "truncated": False,
                "totalStepCount": 0,
                "loopMatrix": {},
                "executedLines": [],
                "error": {
                    "type": type(exc).__name__,
                    "message": str(exc.msg),
                    "line": exc.lineno or 1,
                    "col": exc.offset or 1,
                    "traceback": full_tb,
                },
                "astSummary": None,
            }
        )

    rewritten_ok = False
    code_obj = None
    if enable_ast_rewrite:
        try:
            tree_copy = ast.parse(source, filename="<learner.py>")
            rewritten = _ExpressionRewriter(source_lines).visit(tree_copy)
            ast.fix_missing_locations(rewritten)
            code_obj = compile(rewritten, "<learner.py>", "exec")
            rewritten_ok = True
        except Exception:
            code_obj = compile(raw_tree, "<learner.py>", "exec")
    else:
        code_obj = compile(raw_tree, "<learner.py>", "exec")

    def __pl_eval(eid, ln, c1, c2, seg, val, is_void):
        pending_exprs.append(
            {
                "id": eid,
                "line": ln,
                "col": c1,
                "endCol": c2,
                "expr": seg,
                "valueRepr": _safe_repr(val, 40),
                "typeName": _type_tag(val),
                "voidNone": bool(is_void and val is None),
            }
        )
        return val

    def __pl_bool(eid, ln, c1, c2, seg, op_kind, items):
        result = None
        short_circuited = False
        for i, (iln, ic1, ic2, iseg, thunk) in enumerate(items):
            if short_circuited:
                pending_skips.append(
                    {
                        "line": iln,
                        "col": ic1,
                        "endCol": ic2,
                        "reason": f"Short-circuited by '{op_kind}'",
                    }
                )
                pending_exprs.append(
                    {
                        "id": f"{eid}_s{i}",
                        "line": iln,
                        "col": ic1,
                        "endCol": ic2,
                        "expr": iseg,
                        "valueRepr": "skipped",
                        "typeName": "NoneType",
                        "skipped": True,
                    }
                )
                continue
            val = thunk()
            result = val
            if op_kind == "and" and not val:
                short_circuited = True
            elif op_kind == "or" and val:
                short_circuited = True
        pending_exprs.append(
            {
                "id": eid,
                "line": ln,
                "col": c1,
                "endCol": c2,
                "expr": seg,
                "valueRepr": _safe_repr(result, 40),
                "typeName": _type_tag(result),
            }
        )
        return result

    def __pl_compare(eid, ln, c1, c2, seg, left_thunk, pairs):
        left_val = left_thunk()
        ok = True
        short_circuited = False
        for i, (op_name, rln, rc1, rc2, rseg, rthunk) in enumerate(pairs):
            if short_circuited:
                pending_skips.append(
                    {
                        "line": rln,
                        "col": rc1,
                        "endCol": rc2,
                        "reason": "Skipped in chained comparison",
                    }
                )
                continue
            right_val = rthunk()
            ok = bool(_compare_op(op_name, left_val, right_val))
            left_val = right_val
            if not ok:
                short_circuited = True
        pending_exprs.append(
            {
                "id": eid,
                "line": ln,
                "col": c1,
                "endCol": c2,
                "expr": seg,
                "valueRepr": repr(ok),
                "typeName": "bool",
            }
        )
        return ok

    # Wrap sqlite3.connect so Lens D gets real live table/PRAGMA/row diffs safely
    # (Never call conn.execute() inside set_trace_callback — defer introspection to _capture!)
    real_connect = sqlite3.connect
    pending_sql_events = []
    sql_callbacks = {}

    def _tracked_connect(*args, **kwargs):
        conn = real_connect(*args, **kwargs)
        active_sql_conns.append(conn)

        def _on_sql(stmt):
            st = (stmt or "").strip()
            if not st or st.upper().startswith("PRAGMA") or "sqlite_master" in st:
                return
            if st.upper().startswith('SELECT * FROM "'):
                return
            pending_sql_events.append((conn, st))

        sql_callbacks[id(conn)] = _on_sql
        conn.set_trace_callback(_on_sql)
        return conn

    orig_connect = sqlite3.connect
    sqlite3.connect = _tracked_connect

    def _serialize_state(frame):
        frames_out = []
        heap_map = {}
        var_to_heap = {}
        aliasing_events = []

        # Collect call stack rooted in <learner.py>
        stack = []
        cur = frame
        while cur is not None:
            if cur.f_code.co_filename == "<learner.py>":
                stack.append(cur)
            cur = cur.f_back
        stack.reverse()

        def _add_heap(obj):
            oid = f"0x{id(obj) & 0xFFFF:04x}"
            if oid in heap_map:
                return oid
            t = _type_tag(obj)
            if t not in ("list", "dict", "tuple", "set", "function", "file"):
                return None
            mutable = t in ("list", "dict", "set", "file")
            items = None
            if t == "list":
                items = [
                    {"key": str(idx), "valueRepr": _safe_repr(el, 24)}
                    for idx, el in enumerate(obj[:_MAX_HEAP_ITEMS])
                ]
                if len(obj) > _MAX_HEAP_ITEMS:
                    items.append({"key": "…", "valueRepr": f"+{len(obj) - _MAX_HEAP_ITEMS} more"})
            elif t == "tuple":
                items = [
                    {"key": str(idx), "valueRepr": _safe_repr(el, 24)}
                    for idx, el in enumerate(obj[:_MAX_HEAP_ITEMS])
                ]
            elif t == "dict":
                items = []
                for idx, (k, v) in enumerate(obj.items()):
                    if idx >= _MAX_HEAP_ITEMS:
                        items.append({"key": "…", "valueRepr": f"+{len(obj) - _MAX_HEAP_ITEMS} more"})
                        break
                    items.append({"key": _safe_repr(k, 18), "valueRepr": _safe_repr(v, 24)})
            elif t == "set":
                items = [
                    {"valueRepr": _safe_repr(el, 24)}
                    for idx, el in enumerate(obj)
                    if idx < _MAX_HEAP_ITEMS
                ]
            heap_map[oid] = {
                "id": oid,
                "typeName": t,
                "repr": _safe_repr(obj, 48),
                "mutable": mutable,
                "items": items,
                "aliasCount": 0,
            }
            return oid

        for f in stack:
            fname = f.f_code.co_name
            locals_out = []
            prev_map = prev_frame_vars.get(fname, {})
            new_map = {}
            for k, v in f.f_locals.items():
                if _is_internal_name(k):
                    continue
                if isinstance(v, type(sys)):
                    continue
                t = _type_tag(v)
                r = _safe_repr(v, 44)
                ref_id = _add_heap(v)
                if ref_id:
                    var_to_heap.setdefault(ref_id, []).append(f"{fname}.{k}" if fname != "<module>" else k)
                changed = prev_map.get(k) != r
                new_map[k] = r
                locals_out.append(
                    {
                        "name": k,
                        "valueRepr": r,
                        "typeName": t,
                        "refId": ref_id,
                        "changed": changed,
                    }
                )
            prev_frame_vars[fname] = new_map
            frames_out.append(
                {
                    "name": fname,
                    "line": f.f_lineno,
                    "locals": locals_out,
                }
            )

        for oid, var_names in var_to_heap.items():
            h = heap_map[oid]
            h["aliasCount"] = len(var_names)
            sig = h["repr"]
            if h["mutable"] and h["aliasCount"] >= 2:
                if oid in prev_heap_sigs and prev_heap_sigs[oid] != sig:
                    aliasing_events.append(
                        {
                            "objectId": oid,
                            "vars": var_names,
                            "message": f"Aliasing Pulse: mutating via {', '.join(var_names)} changed shared {h['typeName']} {oid}",
                        }
                    )
                prev_heap_sigs[oid] = sig
            elif h["mutable"]:
                prev_heap_sigs[oid] = sig

        return frames_out, list(heap_map.values()), aliasing_events

    def _capture(frame, event, line_no, exc_info=None, ret_val=None):
        nonlocal prev_sql_tables
        total_step_count[0] += 1
        if len(steps) >= _MAX_STEPS:
            truncated[0] = True
            return
        if line_no and line_no > 0:
            executed_lines.add(line_no)
        if pending_sql_events:
            last_conn, last_stmt = pending_sql_events[-1]
            pending_sql_events.clear()
            try:
                last_conn.set_trace_callback(None)
                snap = _introspect_sqlite(last_conn, last_stmt, prev_sql_tables)
                prev_sql_tables = snap["tables"]
                latest_sql_snapshot[0] = snap
            except Exception:
                pass
            finally:
                try:
                    cb = sql_callbacks.get(id(last_conn))
                    if cb:
                        last_conn.set_trace_callback(cb)
                except Exception:
                    pass
        frames_out, heap_out, alias_out = _serialize_state(frame)
        exprs = list(pending_exprs)
        skips = list(pending_skips)
        pending_exprs.clear()
        pending_skips.clear()

        step = {
            "stepIndex": len(steps),
            "line": line_no or 1,
            "event": event,
            "funcName": frame.f_code.co_name,
            "stdoutSoFar": stdout_buf.getvalue()[-4000:],
            "frames": frames_out,
            "heap": heap_out,
            "aliasingEvents": alias_out,
            "expressions": exprs[-16:],
            "skippedRanges": skips[-12:],
            "fileTape": dict(latest_file_event[0]) if latest_file_event[0] else None,
            "sqlSnapshot": latest_sql_snapshot[0],
            "exception": exc_info,
            "returnValue": ret_val,
        }
        steps.append(step)

    # Loop iteration tracker for Lens B Projection Box Matrix
    loop_matrix = {}
    for l_start, l_end in loops:
        loop_matrix[str(l_start)] = {
            "loopLine": l_start,
            "endLine": l_end,
            "variables": [],
            "iterations": [],
            "summarized": False,
        }

    def _record_loop_iter(frame, line_no):
        key = str(line_no)
        if key not in loop_matrix:
            return
        entry = loop_matrix[key]
        row = {}
        for k, v in frame.f_locals.items():
            if _is_internal_name(k) or isinstance(v, type(sys)) or callable(v):
                continue
            row[k] = _safe_repr(v, 28)
            if k not in entry["variables"]:
                entry["variables"].append(k)
        if row:
            entry["iterations"].append(row)

    # Scoped PEP 669 sys.monitoring setup
    has_monitoring = hasattr(sys, "monitoring")
    tool_id = None
    if has_monitoring:
        tool_id = sys.monitoring.DEBUGGER_ID
        try:
            sys.monitoring.free_tool_id(tool_id)
        except Exception:
            pass
        sys.monitoring.use_tool_id(tool_id, "pylens-studio")

        def _on_line(code, line_no):
            if code.co_filename != "<learner.py>":
                return
            frame = sys._getframe(1)
            _record_loop_iter(frame, line_no)
            _capture(frame, "line", line_no)

        def _on_start(code, offset):
            if code.co_filename != "<learner.py>":
                return
            if code.co_name == "<module>":
                return
            frame = sys._getframe(1)
            _capture(frame, "call", frame.f_lineno)

        def _on_return(code, offset, retval):
            if code.co_filename != "<learner.py>":
                return
            if code.co_name == "<module>":
                return
            frame = sys._getframe(1)
            _capture(frame, "return", frame.f_lineno, ret_val=_safe_repr(retval, 44))

        def _on_raise(code, offset, exc):
            if code.co_filename != "<learner.py>":
                return
            frame = sys._getframe(1)
            _capture(
                frame,
                "exception",
                frame.f_lineno,
                exc_info={"type": type(exc).__name__, "message": str(exc), "line": frame.f_lineno},
            )

        sys.monitoring.register_callback(tool_id, sys.monitoring.events.LINE, _on_line)
        sys.monitoring.register_callback(tool_id, sys.monitoring.events.PY_START, _on_start)
        sys.monitoring.register_callback(tool_id, sys.monitoring.events.PY_RETURN, _on_return)
        sys.monitoring.register_callback(tool_id, sys.monitoring.events.RAISE, _on_raise)

        code_objs = []
        _collect_code_objects(code_obj, code_objs)
        ev_mask = (
            sys.monitoring.events.LINE
            | sys.monitoring.events.PY_START
            | sys.monitoring.events.PY_RETURN
        )
        for co in code_objs:
            sys.monitoring.set_local_events(tool_id, co, ev_mask)
        sys.monitoring.set_events(tool_id, sys.monitoring.events.RAISE)

    ns = {
        "__name__": "__main__",
        "__pl_eval": __pl_eval,
        "__pl_bool": __pl_bool,
        "__pl_compare": __pl_compare,
        "input": _custom_input,
        "open": _trace_file_proxy(builtins.open, lambda ev: latest_file_event.__setitem__(0, ev)),
    }

    error_payload = None
    orig_stdout, orig_stderr = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = stdout_buf, stderr_buf

    try:
        exec(code_obj, ns)
        if pending_sql_events and steps:
            last_conn, last_stmt = pending_sql_events[-1]
            pending_sql_events.clear()
            try:
                last_conn.set_trace_callback(None)
                snap = _introspect_sqlite(last_conn, last_stmt, prev_sql_tables)
                prev_sql_tables = snap["tables"]
                steps[-1]["sqlSnapshot"] = snap
            except Exception:
                pass
    except SystemExit as exc:
        if exc.code not in (None, 0):
            error_payload = {
                "type": "SystemExit",
                "message": f"Exited with status {exc.code}",
                "line": 1,
                "traceback": f"SystemExit: {exc.code}\n",
            }
            stderr_buf.write(error_payload["traceback"])
    except BaseException as exc:
        tb_list = traceback.extract_tb(exc.__traceback__)
        user_frames = [f for f in tb_list if f.filename == "<learner.py>"]
        err_line = user_frames[-1].lineno if user_frames else 1
        lines = []
        for f in user_frames:
            src_line = source_lines[f.lineno - 1] if 0 < f.lineno <= len(source_lines) else ""
            lines.append(f'  File "<learner.py>", line {f.lineno}, in {f.name}\n    {src_line.strip()}')
        tb_str = "Traceback (most recent call last):\n" + "\n".join(lines) + f"\n{type(exc).__name__}: {exc}\n"
        stderr_buf.write(tb_str)
        error_payload = {
            "type": type(exc).__name__,
            "message": str(exc),
            "line": err_line or 1,
            "traceback": tb_str,
        }
    finally:
        sys.stdout, sys.stderr = orig_stdout, orig_stderr
        sqlite3.connect = orig_connect
        if has_monitoring and tool_id is not None:
            try:
                sys.monitoring.set_events(tool_id, 0)
                sys.monitoring.register_callback(tool_id, sys.monitoring.events.LINE, None)
                sys.monitoring.register_callback(tool_id, sys.monitoring.events.PY_START, None)
                sys.monitoring.register_callback(tool_id, sys.monitoring.events.PY_RETURN, None)
                sys.monitoring.register_callback(tool_id, sys.monitoring.events.RAISE, None)
                sys.monitoring.free_tool_id(tool_id)
            except Exception:
                pass
        for conn in active_sql_conns:
            try:
                conn.close()
            except Exception:
                pass

    # Summarize long loops (first 25 + last 10 iterations, PRD §5.2)
    formatted_loops = {}
    for k, entry in loop_matrix.items():
        iters = entry["iterations"]
        if not iters:
            continue
        if len(iters) > 35:
            formatted_loops[k] = {
                "loopLine": entry["loopLine"],
                "variables": entry["variables"],
                "iterations": iters[:25] + [{"_summary": f"… {len(iters) - 35} iterations omitted …"}] + iters[-10:],
                "summarized": True,
            }
        else:
            formatted_loops[k] = {
                "loopLine": entry["loopLine"],
                "variables": entry["variables"],
                "iterations": iters,
                "summarized": False,
            }

    return json.dumps(
        {
            "ok": error_payload is None,
            "engine": "pyodide-314",
            "pythonVersion": sys.version.split()[0],
            "durationMs": round((time.perf_counter() - t0) * 1000, 1),
            "stdout": stdout_buf.getvalue(),
            "stderr": stderr_buf.getvalue(),
            "steps": steps,
            "truncated": truncated[0],
            "totalStepCount": total_step_count[0],
            "loopMatrix": formatted_loops,
            "executedLines": sorted(executed_lines),
            "error": error_payload,
            "astSummary": ast_sum,
            "rewritten": rewritten_ok,
        }
    )


def run_qa_suite(assertions_json, function_name, wheat_source, chaffs_json):
    assertions = json.loads(assertions_json)
    chaffs = json.loads(chaffs_json)

    def _compile_fn(src):
        ns = {}
        exec(compile(src, "<qa_candidate.py>", "exec"), ns)
        if function_name not in ns:
            raise NameError(f"Function '{function_name}' not defined")
        return ns[function_name]

    def _eval_case(fn, input_expr):
        # Evaluate argument tuple safely using pure literals / expressions
        args = eval(f"({input_expr},)", {"__builtins__": {}}, {})
        res = fn(*args)
        return repr(res)

    try:
        wheat_fn = _compile_fn(wheat_source)
    except Exception as exc:
        return json.dumps({"ok": False, "error": str(exc), "wheatPassed": False, "testOutcomes": [], "mutants": []})

    test_outcomes = []
    all_valid = True
    mutant_caught = {c["id"]: None for c in chaffs}

    chaff_fns = {}
    for c in chaffs:
        try:
            chaff_fns[c["id"]] = _compile_fn(c["pythonSource"])
        except Exception:
            chaff_fns[c["id"]] = None

    for tc in assertions:
        try:
            actual = _eval_case(wheat_fn, tc["inputExpr"])
        except Exception as exc:
            actual = f"{type(exc).__name__}: {exc}"
        expected_norm = str(tc["expectedOutput"]).strip()
        try:
            expected_eval = repr(eval(expected_norm, {"__builtins__": {}}, {}))
        except Exception:
            expected_eval = expected_norm

        valid = (actual == expected_eval) or (actual == expected_norm)
        if not valid:
            all_valid = False

        caught_here = []
        if valid:
            for c in chaffs:
                fn = chaff_fns.get(c["id"])
                if fn is None:
                    continue
                try:
                    c_actual = _eval_case(fn, tc["inputExpr"])
                except Exception as exc:
                    c_actual = f"{type(exc).__name__}: {exc}"
                if c_actual != actual:
                    caught_here.append(c["id"])
                    if mutant_caught[c["id"]] is None:
                        mutant_caught[c["id"]] = tc["id"]

        test_outcomes.append(
            {
                "id": tc["id"],
                "inputExpr": tc["inputExpr"],
                "expectedOutput": expected_norm,
                "wheatActual": actual,
                "valid": valid,
                "caughtMutantIds": caught_here,
            }
        )

    mutants_out = [
        {
            "id": c["id"],
            "name": c["name"],
            "description": c["description"],
            "caught": mutant_caught[c["id"]] is not None,
            "caughtByTestId": mutant_caught[c["id"]],
        }
        for c in chaffs
    ]

    return json.dumps(
        {
            "ok": True,
            "wheatPassed": all_valid,
            "testOutcomes": test_outcomes,
            "mutants": mutants_out,
        }
    )


def build_flowchart(source):
    """Build a structured Control-Flow Graph (nodes + edges) from Python source using stdlib ast.

    Never relies on regular expressions. Reports SyntaxError cleanly instead of emitting a fake graph.
    """
    try:
        tree = ast.parse(source or "", filename="<flowchart.py>")
    except SyntaxError as exc:
        return json.dumps(
            {
                "ok": False,
                "error": f"SyntaxError on line {exc.lineno or 1}: {exc.msg}",
                "errorLine": exc.lineno or 1,
                "nodes": [],
                "edges": [],
                "warnings": [],
            }
        )

    nodes = []
    edges = []
    warnings = []
    seq = [0]

    def _new_node(kind, label, line, end_line=None):
        seq[0] += 1
        nid = f"n{seq[0]}"
        nodes.append(
            {
                "id": nid,
                "kind": kind,
                "label": label if len(label) <= 58 else label[:57] + "…",
                "line": line or 1,
                "endLine": end_line or line or 1,
            }
        )
        return nid

    def _edge(src, dst, label=""):
        if src and dst:
            edges.append({"id": f"e{len(edges) + 1}", "from": src, "to": dst, "label": label})

    def _src_short(stmt):
        try:
            text = ast.unparse(stmt).replace("\n", " ")
        except Exception:
            text = type(stmt).__name__
        return text if len(text) <= 54 else text[:53] + "…"

    def _classify_simple(stmt):
        if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            fn = stmt.value.func
            fn_name = fn.id if isinstance(fn, ast.Name) else (fn.attr if isinstance(fn, ast.Attribute) else "")
            if fn_name in ("print", "input"):
                return "io"
            return "call"
        if isinstance(stmt, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            rhs = getattr(stmt, "value", None)
            if isinstance(rhs, ast.Call) and isinstance(rhs.func, ast.Name) and rhs.func.id == "input":
                return "io"
        return "process"

    def _build_block(stmts, entries, loop_ctx=None, func_end=None):
        """Wire a sequence of statements from `entries` (list of (node_id, edge_label)).

        Returns a list of open outgoing exits `(node_id, edge_label)`.
        """
        cur_exits = list(entries)
        for stmt in stmts:
            if not cur_exits:
                # Unreachable statement after return/break/continue; still surface disconnected note
                warnings.append(f"Line {getattr(stmt, 'lineno', 1)} may be unreachable.")
                break

            ln = getattr(stmt, "lineno", 1)
            eln = getattr(stmt, "end_lineno", ln)

            if isinstance(stmt, ast.If):
                cond_label = _src_short(stmt.test)
                cond_id = _new_node("decision", f"{cond_label}?", ln, ln)
                for src, lbl in cur_exits:
                    _edge(src, cond_id, lbl)

                then_exits = _build_block(stmt.body, [(cond_id, "True")], loop_ctx, func_end)
                if stmt.orelse:
                    else_exits = _build_block(stmt.orelse, [(cond_id, "False")], loop_ctx, func_end)
                else:
                    else_exits = [(cond_id, "False")]
                cur_exits = then_exits + else_exits

            elif isinstance(stmt, (ast.For, ast.AsyncFor)):
                target_txt = _src_short(stmt.target)
                iter_txt = _src_short(stmt.iter)
                hdr_id = _new_node("loop", f"for {target_txt} in {iter_txt}", ln, ln)
                for src, lbl in cur_exits:
                    _edge(src, hdr_id, lbl)
                local_breaks = []
                body_exits = _build_block(stmt.body, [(hdr_id, "Next")], (hdr_id, local_breaks), func_end)
                for src, lbl in body_exits:
                    _edge(src, hdr_id, lbl or "Loop")
                cur_exits = [(hdr_id, "Done")] + local_breaks

            elif isinstance(stmt, ast.While):
                cond_id = _new_node("loop", f"while {_src_short(stmt.test)}", ln, ln)
                for src, lbl in cur_exits:
                    _edge(src, cond_id, lbl)
                local_breaks = []
                body_exits = _build_block(stmt.body, [(cond_id, "True")], (cond_id, local_breaks), func_end)
                for src, lbl in body_exits:
                    _edge(src, cond_id, lbl or "Loop")
                cur_exits = [(cond_id, "False")] + local_breaks

            elif isinstance(stmt, ast.Break):
                bid = _new_node("jump", "break", ln, eln)
                for src, lbl in cur_exits:
                    _edge(src, bid, lbl)
                if loop_ctx is not None:
                    loop_ctx[1].append((bid, "Break"))
                else:
                    warnings.append(f"break on line {ln} is outside a loop.")
                cur_exits = []

            elif isinstance(stmt, ast.Continue):
                cid = _new_node("jump", "continue", ln, eln)
                for src, lbl in cur_exits:
                    _edge(src, cid, lbl)
                if loop_ctx is not None:
                    _edge(cid, loop_ctx[0], "Continue")
                else:
                    warnings.append(f"continue on line {ln} is outside a loop.")
                cur_exits = []

            elif isinstance(stmt, ast.Return):
                val = _src_short(stmt.value) if stmt.value is not None else "None"
                rid = _new_node("return", f"return {val}", ln, eln)
                for src, lbl in cur_exits:
                    _edge(src, rid, lbl)
                if func_end is not None:
                    _edge(rid, func_end, "")
                cur_exits = []

            elif isinstance(stmt, (ast.FunctionDef, ast.AsyncFunctionDef)):
                args_txt = ", ".join(a.arg for a in stmt.args.args)
                def_id = _new_node("function", f"def {stmt.name}({args_txt})", ln, ln)
                for src, lbl in cur_exits:
                    _edge(src, def_id, lbl)
                f_end = _new_node("end", f"end {stmt.name}", eln, eln)
                body_exits = _build_block(stmt.body, [(def_id, "Body")], None, f_end)
                for src, lbl in body_exits:
                    _edge(src, f_end, lbl)
                cur_exits = [(def_id, "Next")]

            elif isinstance(stmt, ast.Try):
                try_id = _new_node("decision", "try block", ln, ln)
                for src, lbl in cur_exits:
                    _edge(src, try_id, lbl)
                exits = _build_block(stmt.body, [(try_id, "Try")], loop_ctx, func_end)
                for h in stmt.handlers:
                    exc_name = _src_short(h.type) if h.type else "Exception"
                    ex_exits = _build_block(h.body, [(try_id, f"except {exc_name}")], loop_ctx, func_end)
                    exits.extend(ex_exits)
                if stmt.orelse:
                    exits = _build_block(stmt.orelse, exits, loop_ctx, func_end)
                if stmt.finalbody:
                    exits = _build_block(stmt.finalbody, exits, loop_ctx, func_end)
                cur_exits = exits

            elif isinstance(stmt, ast.ClassDef):
                cid = _new_node("function", f"class {stmt.name}", ln, eln)
                for src, lbl in cur_exits:
                    _edge(src, cid, lbl)
                cur_exits = [(cid, "")]

            else:
                if isinstance(stmt, (ast.Match, ast.With, ast.AsyncWith)):
                    warnings.append(f"Simplified view for `{type(stmt).__name__}` on line {ln}.")
                kind = _classify_simple(stmt)
                nid = _new_node(kind, _src_short(stmt), ln, eln)
                for src, lbl in cur_exits:
                    _edge(src, nid, lbl)
                cur_exits = [(nid, "")]

        return cur_exits

    start_id = _new_node("start", "Start", 1, 1)
    open_exits = _build_block(tree.body, [(start_id, "")])
    end_line = max((getattr(s, "end_lineno", 1) or 1 for s in tree.body), default=1)
    end_id = _new_node("end", "End", end_line, end_line)
    for src, lbl in open_exits:
        _edge(src, end_id, lbl)

    return json.dumps(
        {
            "ok": True,
            "nodes": nodes,
            "edges": edges,
            "warnings": warnings,
        }
    )
