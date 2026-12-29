"""Curriculum KC parameters & default card/error mastery seeds."""
from __future__ import annotations

KC_PARAMS: dict[str, tuple[float, float, float]] = {
    "ch01.hardware_flow": (-0.3, 0.65, -0.15),
    "ch01.syntax_semantics": (-0.4, 0.7, -0.18),
    "ch02.precedence": (-0.25, 0.72, -0.15),
    "ch02.types_input": (-0.35, 0.68, -0.16),
    "ch03.branching": (-0.35, 0.72, -0.15),
    "ch03.short_circuit": (-0.55, 0.75, -0.2),
    "ch03.try_except": (-0.45, 0.7, -0.18),
    "ch04.call_stack": (-0.4, 0.72, -0.18),
    "ch04.fruitful_void": (-0.45, 0.74, -0.18),
    "ch05.accumulators": (-0.35, 0.72, -0.15),
    "ch05.extrema_sentinel": (-0.5, 0.74, -0.18),
    "ch06.slicing": (-0.35, 0.72, -0.15),
    "ch06.immutability_methods": (-0.4, 0.72, -0.16),
    "ch07.file_streaming": (-0.4, 0.72, -0.18),
    "ch07.qa_mindset": (-0.5, 0.7, -0.16),
    "ch08.aliasing": (-0.5, 0.74, -0.2),
    "ch08.split_guard": (-0.45, 0.72, -0.18),
    "ch09.dict_histogram": (-0.4, 0.75, -0.18),
    "ch09.dict_max": (-0.48, 0.74, -0.18),
    "ch10.tuple_unpack": (-0.38, 0.72, -0.15),
    "ch10.dsu_sort": (-0.55, 0.76, -0.2),
    "ch11.sql_crud": (-0.45, 0.74, -0.18),
    "ch11.normalization": (-0.6, 0.76, -0.22),
    "ch11.fk_join": (-0.58, 0.75, -0.2),
    "ch12.etl_cache": (-0.5, 0.75, -0.18),
    "ch12.pagerank": (-0.62, 0.76, -0.2),
    "ch12.forum_viz": (-0.55, 0.74, -0.18),
}

INITIAL_CARDS: list[tuple[str, str, int]] = [
    ("mc-ch1-1", "ch01.syntax_semantics", 1),
    ("mc-ch2-1", "ch02.precedence", 2),
    ("mc-ch3-1", "ch03.short_circuit", 3),
    ("mc-ch4-1", "ch04.fruitful_void", 4),
    ("mc-ch5-1", "ch05.extrema_sentinel", 5),
    ("mc-ch6-1", "ch06.slicing", 6),
    ("mc-ch7-1", "ch07.file_streaming", 7),
    ("mc-ch8-1", "ch08.aliasing", 8),
    ("mc-ch9-1", "ch09.dict_histogram", 9),
    ("mc-ch10-1", "ch10.tuple_unpack", 10),
    ("mc-ch11-1", "ch11.sql_crud", 11),
    ("mc-ch12-1", "ch12.pagerank", 12),
]

DEFAULT_ERROR_MASTERY: dict[str, float] = {
    "SyntaxError": 0.32,
    "IndentationError": 0.35,
    "NameError": 0.28,
    "TypeError": 0.25,
    "ValueError": 0.26,
    "IndexError": 0.22,
    "KeyError": 0.24,
    "ZeroDivisionError": 0.30,
    "FileNotFoundError": 0.20,
}
