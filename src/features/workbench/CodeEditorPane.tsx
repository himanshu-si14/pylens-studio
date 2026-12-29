import { useEffect, useRef } from 'react';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  WidgetType,
  keymap,
  lineNumbers,
  type DecorationSet,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { TraceStep } from '../../types/schema';

interface TraceOverlayPayload {
  activeLine: number | null;
  errorLine: number | null;
  chips: Array<{ line: number; text: string; isVoid?: boolean }>;
  skipped: Array<{ line: number; col: number; endCol: number }>;
}

const setTraceOverlay = StateEffect.define<TraceOverlayPayload>();

class InlineChipWidget extends WidgetType {
  text: string;
  isVoid: boolean;

  constructor(text: string, isVoid = false) {
    super();
    this.text = text;
    this.isVoid = isVoid;
  }

  toDOM() {
    const span = document.createElement('span');
    span.className = this.isVoid ? 'cm-inline-chip cm-inline-chip-none' : 'cm-inline-chip';
    span.textContent = `→ ${this.text}`;
    span.setAttribute('aria-hidden', 'true');
    return span;
  }

  eq(other: InlineChipWidget) {
    return other.text === this.text && other.isVoid === this.isVoid;
  }
}

const traceDecorationField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decos, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setTraceOverlay)) {
        const { activeLine, errorLine, chips, skipped } = effect.value;
        const builder = new RangeSetBuilder<Decoration>();
        const doc = tr.state.doc;

        // Collect decorations sorted by position (required by RangeSetBuilder)
        type Entry = { from: number; to: number; deco: Decoration; side: number };
        const entries: Entry[] = [];

        if (activeLine !== null && activeLine >= 1 && activeLine <= doc.lines) {
          const line = doc.line(activeLine);
          entries.push({
            from: line.from,
            to: line.from,
            deco: Decoration.line({ class: 'cm-exec-line' }),
            side: 0,
          });
        }

        if (errorLine !== null && errorLine >= 1 && errorLine <= doc.lines) {
          const line = doc.line(errorLine);
          entries.push({
            from: line.from,
            to: line.from,
            deco: Decoration.line({ class: 'cm-error-line' }),
            side: 0,
          });
        }

        for (const sk of skipped) {
          if (sk.line >= 1 && sk.line <= doc.lines) {
            const line = doc.line(sk.line);
            const from = Math.min(line.to, line.from + Math.max(0, sk.col));
            const to = Math.min(line.to, line.from + Math.max(sk.col, sk.endCol));
            if (to > from) {
              entries.push({
                from,
                to,
                deco: Decoration.mark({ class: 'cm-shortcircuit-dim' }),
                side: 1,
              });
            }
          }
        }

        for (const chip of chips) {
          if (chip.line >= 1 && chip.line <= doc.lines) {
            const line = doc.line(chip.line);
            entries.push({
              from: line.to,
              to: line.to,
              deco: Decoration.widget({
                widget: new InlineChipWidget(chip.text, chip.isVoid),
                side: 1,
              }),
              side: 2,
            });
          }
        }

        entries.sort((a, b) => a.from - b.from || a.side - b.side || a.to - b.to);
        for (const e of entries) {
          builder.add(e.from, e.to, e.deco);
        }
        return builder.finish();
      }
    }
    return tr.docChanged ? decos.map(tr.changes) : decos;
  },
  provide: (f) => EditorView.decorations.from(f),
});

function buildHighlightStyle(keywordMode: boolean) {
  return HighlightStyle.define([
    { tag: tags.keyword, color: 'var(--syn-keyword)', fontWeight: keywordMode ? '700' : '500' },
    { tag: tags.controlKeyword, color: 'var(--syn-keyword)', fontWeight: keywordMode ? '700' : '500' },
    { tag: tags.definitionKeyword, color: 'var(--syn-keyword)', fontWeight: '700' },
    { tag: tags.operatorKeyword, color: 'var(--syn-keyword)', fontWeight: '600' },
    { tag: tags.string, color: 'var(--syn-string)' },
    { tag: tags.number, color: 'var(--syn-number)' },
    { tag: tags.comment, color: 'var(--syn-comment)', fontStyle: 'italic' },
    { tag: tags.variableName, color: 'var(--syn-ident)' },
    { tag: tags.function(tags.variableName), color: 'var(--syn-builtin)' },
    { tag: tags.bool, color: 'var(--type-bool)', fontWeight: '600' },
    { tag: tags.null, color: 'var(--type-none)', fontWeight: '600' },
    { tag: tags.operator, color: 'var(--syn-op)' },
  ]);
}

interface Props {
  value: string;
  onChange: (code: string) => void;
  step: TraceStep | null;
  errorLine: number | null;
  keywordMode: boolean;
  readOnly?: boolean;
  onRunHotkey?: () => void;
}

export function CodeEditorPane({
  value,
  onChange,
  step,
  errorLine,
  keywordMode,
  readOnly = false,
  onRunHotkey,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunHotkey);
  onChangeRef.current = onChange;
  onRunRef.current = onRunHotkey;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        history(),
        python(),
        indentUnit.of('    '), // Strict 4-space auto-indent
        syntaxHighlighting(buildHighlightStyle(keywordMode)),
        traceDecorationField,
        EditorState.tabSize.of(4),
        EditorState.readOnly.of(readOnly),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current?.();
              return true;
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.contentAttributes.of({
          'aria-label': 'Python Code Editor. Press Escape then Tab to move focus outside the editor.',
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Recreate when readOnly or keywordMode changes cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keywordMode, readOnly]);

  // Sync external document replacements (e.g. switching chapters/exercises/retreat snapshots)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Sync live execution band, inline expression collapse chips, and short-circuit dimming
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const chips: Array<{ line: number; text: string; isVoid?: boolean }> = [];
    if (step) {
      const topExpr = [...step.expressions]
        .reverse()
        .find((e) => !e.skipped && e.line === step.line);
      if (topExpr) {
        chips.push({
          line: step.line,
          text: topExpr.voidNone ? 'None (void!)' : topExpr.valueRepr,
          isVoid: topExpr.voidNone,
        });
      }
      if (step.skippedRanges.length > 0) {
        chips.push({
          line: step.skippedRanges[0].line,
          text: 'short-circuited',
          isVoid: true,
        });
      }
    }

    view.dispatch({
      effects: setTraceOverlay.of({
        activeLine: step?.line ?? null,
        errorLine,
        chips,
        skipped: step?.skippedRanges ?? [],
      }),
    });
  }, [step, errorLine]);

  return (
    <div className="cm-shell" ref={hostRef} />
  );
}
