import { useEffect, useRef } from 'react';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import {
  HighlightStyle,
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  WidgetType,
  highlightActiveLine,
  highlightActiveLineGutter,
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
  wordWrap?: boolean;
  onRunHotkey?: () => void;
  onSelectionChange?: (selectedText: string) => void;
  jumpToLine?: { line: number; seq: number } | null;
}

export function CodeEditorPane({
  value,
  onChange,
  step,
  errorLine,
  keywordMode,
  readOnly = false,
  wordWrap = false,
  onRunHotkey,
  onSelectionChange,
  jumpToLine = null,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const highlightCompRef = useRef(new Compartment());
  const readOnlyCompRef = useRef(new Compartment());
  const wrapCompRef = useRef(new Compartment());

  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunHotkey);
  const onSelRef = useRef(onSelectionChange);
  onChangeRef.current = onChange;
  onRunRef.current = onRunHotkey;
  onSelRef.current = onSelectionChange;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        foldGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        bracketMatching(),
        python(),
        indentUnit.of('    '),
        highlightCompRef.current.of(syntaxHighlighting(buildHighlightStyle(keywordMode))),
        readOnlyCompRef.current.of(EditorState.readOnly.of(readOnly)),
        wrapCompRef.current.of(wordWrap ? EditorView.lineWrapping : []),
        traceDecorationField,
        EditorState.tabSize.of(4),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current?.();
              return true;
            },
          },
          indentWithTab,
          ...foldKeymap,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
          if (update.selectionSet && onSelRef.current) {
            const { from, to } = update.state.selection.main;
            onSelRef.current(from === to ? '' : update.state.sliceDoc(from, to));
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
    // Mount once; compartment effects reconfigure without losing undo history (BUG-010)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: highlightCompRef.current.reconfigure(syntaxHighlighting(buildHighlightStyle(keywordMode))),
    });
  }, [keywordMode]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: readOnlyCompRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
    });
  }, [readOnly]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: wrapCompRef.current.reconfigure(wordWrap ? EditorView.lineWrapping : []),
    });
  }, [wordWrap]);

  // Sync external document replacements (chapter/exercise/retreat snapshot switch)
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

  // Jump cursor & scroll into view when clicking Flowchart node or traceback line
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jumpToLine) return;
    const clamped = Math.max(1, Math.min(view.state.doc.lines, jumpToLine.line));
    const lineInfo = view.state.doc.line(clamped);
    view.dispatch({
      selection: { anchor: lineInfo.from, head: lineInfo.to },
      effects: EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
    });
  }, [jumpToLine]);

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

  return <div className="cm-shell" ref={hostRef} />;
}
