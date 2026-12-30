"""Exhaustive edge-case tests for Python interactive input() inside packages/tracer/tracer.py."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "packages" / "tracer"))

import tracer  # noqa: E402


def _run_with_replies(code: str, replies, stdin_lines=None, rewrite: bool = True):
    calls = []
    it = iter(replies)

    def _cb(prompt, stdout_before_prompt, call_line, seq):
        calls.append(
            {
                "prompt": prompt,
                "stdoutBeforePrompt": stdout_before_prompt,
                "line": call_line,
                "seq": seq,
            }
        )
        return next(it)

    tracer.set_interactive_input_handler(_cb)
    try:
        res = json.loads(tracer.run_traced_python(code, stdin_lines or [], rewrite))
    finally:
        tracer.set_interactive_input_handler(None)
    return res, calls


def test_case_1_and_2_sequential_name_and_age_single_prompt():
    code = (
        'name = input("Enter your name: ")\n'
        'age = int(input("Enter your age: "))\n'
        'print("Hello", name)\n'
        'print("Your age is", age)\n'
        'print("Next year you will be", age + 1)\n'
    )
    res, calls = _run_with_replies(
        code,
        [{"action": "value", "value": "Himanshu"}, {"action": "value", "value": "20"}],
    )
    assert res["ok"] is True
    assert len(calls) == 2
    assert calls[0]["prompt"] == "Enter your name: "
    assert calls[0]["stdoutBeforePrompt"] == ""
    assert calls[0]["seq"] == 1 and calls[0]["line"] == 1
    assert calls[1]["prompt"] == "Enter your age: "
    # Prompt must appear exactly ONCE before the second input
    assert calls[1]["stdoutBeforePrompt"] == "Enter your name: Himanshu\n"
    assert calls[1]["seq"] == 2 and calls[1]["line"] == 2
    assert res["stdout"] == (
        "Enter your name: Himanshu\n"
        "Enter your age: 20\n"
        "Hello Himanshu\n"
        "Your age is 20\n"
        "Next year you will be 21\n"
    )


def test_case_4_invalid_integer_raises_python_value_error():
    res, _ = _run_with_replies('age = int(input("Age: "))\nprint(age)\n', [{"action": "value", "value": "hello"}])
    assert res["ok"] is False
    assert res["error"]["type"] == "ValueError"


def test_case_5_empty_input_is_empty_string_not_eof():
    res, _ = _run_with_replies('v = input("Enter: ")\nprint(repr(v))\n', [{"action": "value", "value": ""}])
    assert res["ok"] is True
    assert "''" in res["stdout"]


def test_case_6_input_inside_loop():
    code = (
        "for i in range(3):\n"
        '    v = input(f"Enter {i + 1}: ")\n'
        '    print("Got:", v)\n'
    )
    res, calls = _run_with_replies(
        code,
        [
            {"action": "value", "value": "alpha"},
            {"action": "value", "value": "beta"},
            {"action": "value", "value": "gamma"},
        ],
    )
    assert res["ok"] is True
    assert [c["seq"] for c in calls] == [1, 2, 3]
    assert "Got: alpha\n" in res["stdout"]
    assert "Got: gamma\n" in res["stdout"]


def test_case_7_input_inside_function():
    code = (
        "def get_name():\n"
        '    return input("Name: ")\n'
        "n = get_name()\n"
        "print(n)\n"
    )
    res, calls = _run_with_replies(code, [{"action": "value", "value": "Ada"}])
    assert res["ok"] is True
    assert calls[0]["line"] == 2
    assert res["stdout"].endswith("Ada\n")


def test_case_8_9_10_no_prompt_spaces_and_unicode():
    code = (
        "a = input()\n"
        'b = input("Addr: ")\n'
        'c = input("Msg: ")\n'
        "print(a, '|', b, '|', c)\n"
    )
    res, calls = _run_with_replies(
        code,
        [
            {"action": "value", "value": "plain"},
            {"action": "value", "value": "Ranchi Jharkhand India"},
            {"action": "value", "value": "नमस्ते PyLens 🚀"},
        ],
    )
    assert res["ok"] is True
    assert calls[0]["prompt"] == ""
    assert "plain | Ranchi Jharkhand India | नमस्ते PyLens 🚀\n" in res["stdout"]


def test_case_11_cancel_raises_keyboard_interrupt():
    res, _ = _run_with_replies('x = input("Name: ")\nprint(x)\n', [{"action": "cancel"}])
    assert res["ok"] is False
    assert res["error"]["type"] == "KeyboardInterrupt"


def test_case_14_eof_distinct_from_empty_string():
    res, _ = _run_with_replies('x = input("Name: ")\nprint(x)\n', [{"action": "eof"}])
    assert res["ok"] is False
    assert res["error"]["type"] == "EOFError"


def test_case_13_and_15_output_ordering_and_no_input():
    res1, calls1 = _run_with_replies(
        'print("Starting")\nx = input("Num: ")\nprint("Finished")\n',
        [{"action": "value", "value": "7"}],
    )
    assert res1["ok"] is True
    assert calls1[0]["stdoutBeforePrompt"] == "Starting\n"
    assert res1["stdout"].index("Starting") < res1["stdout"].index("Num: 7") < res1["stdout"].index("Finished")

    res2, calls2 = _run_with_replies('print("Hello World")\n', [])
    assert res2["ok"] is True
    assert calls2 == []


def test_stdin_queue_exhaustion_switches_to_live_input():
    code = (
        'a = input("1: ")\n'
        'b = input("2: ")\n'
        'c = input("3: ")\n'
        "print(a, b, c)\n"
    )
    res, calls = _run_with_replies(
        code,
        [{"action": "value", "value": "30"}],
        stdin_lines=["10", "20"],
    )
    assert res["ok"] is True
    assert len(calls) == 1
    assert calls[0]["prompt"] == "3: "
    assert "1: 10\n2: 20\n" in calls[0]["stdoutBeforePrompt"]
    assert res["stdout"].endswith("10 20 30\n")
