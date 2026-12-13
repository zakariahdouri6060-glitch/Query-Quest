import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { EditorView, keymap, placeholder as cmPlaceholder } from '@codemirror/view';
import { EditorState, Compartment, Prec } from '@codemirror/state';
import { basicSetup } from 'codemirror';
import { sql, MariaSQL } from '@codemirror/lang-sql';

export interface SqlEditorHandle {
  insert: (text: string) => void;
  focus: () => void;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  schema: Record<string, string[]>;
  placeholder?: string;
}

const theme = EditorView.theme({
  '&': { fontSize: '15px', backgroundColor: 'transparent', height: '100%' },
  '.cm-content': { fontFamily: "'JetBrains Mono', ui-monospace, monospace", padding: '12px 0', caretColor: '#FF6B5B' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: '#9AA3B8' },
  '.cm-activeLine': { backgroundColor: 'rgba(31,181,168,0.07)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#1E2A4A' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftWidth: '2px', borderLeftColor: '#FF6B5B' },
  '.cm-tooltip-autocomplete': { borderRadius: '10px', border: '2px solid #1E2A4A', overflow: 'hidden', fontFamily: "'JetBrains Mono', monospace" },
  '.cm-scroller': { overflow: 'auto' },
});

export const SqlEditor = forwardRef<SqlEditorHandle, Props>(function SqlEditor({ value, onChange, onRun, schema, placeholder }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lang = useRef(new Compartment());
  const runRef = useRef(onRun);
  const changeRef = useRef(onChange);
  runRef.current = onRun;
  changeRef.current = onChange;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          lang.current.of(sql({ dialect: MariaSQL, schema, upperCaseKeywords: true })),
          theme,
          EditorView.lineWrapping,
          cmPlaceholder(placeholder ?? ''),
          Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (runRef.current(), true) }])),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) changeRef.current(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: lang.current.reconfigure(sql({ dialect: MariaSQL, schema, upperCaseKeywords: true })) });
  }, [schema]);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  useImperativeHandle(ref, () => ({
    insert(text) {
      const v = view.current;
      if (!v) return;
      const { from, to } = v.state.selection.main;
      const before = v.state.sliceDoc(Math.max(0, from - 1), from);
      const pad = before && !/[\s(,.]/.test(before) ? ' ' : '';
      v.dispatch({ changes: { from, to, insert: pad + text }, selection: { anchor: from + pad.length + text.length } });
      v.focus();
    },
    focus() {
      view.current?.focus();
    },
  }));

  return <div className="editor-host" ref={host} />;
});
