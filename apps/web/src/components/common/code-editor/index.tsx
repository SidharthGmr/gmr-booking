'use client';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { OnMount } from '@monaco-editor/react';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

/**
 * Monaco (the VS Code editor) for code fields: page HTML, CSS, JavaScript, tracking snippets
 * and JSON-LD.
 *
 * Loaded with `ssr: false` because Monaco touches `window` and web workers. The editor core is
 * fetched from the jsDelivr CDN by `@monaco-editor/react`'s default loader, which keeps the
 * multi-megabyte bundle out of the app build; the admin therefore needs network access to the
 * CDN the first time an editor opens (the browser caches it afterwards).
 */
const MonacoEditor = dynamic(() => import('@monaco-editor/react').then((mod) => mod.default), {
  ssr: false,
  loading: () => <Skeleton className="h-full min-h-[120px] w-full rounded-none" />,
});

export type CodeLanguage = 'html' | 'css' | 'javascript' | 'json';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: CodeLanguage;
  /** CSS height of the editor surface. */
  height?: number | string;
  /** Shown above the code while the editor is empty - Monaco has no native placeholder. */
  placeholder?: string;
  readOnly?: boolean;
  className?: string;
  'aria-label'?: string;
}

/** Tracks the `dark` class the theme provider puts on <html>, so the editor follows the admin. */
function useIsDark(): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains('dark'));
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

export default function CodeEditor({ value, onChange, language, height = 320, placeholder, readOnly, className, ...rest }: CodeEditorProps) {
  const dark = useIsDark();
  const [focused, setFocused] = useState(false);

  const handleMount: OnMount = (editor) => {
    editor.onDidFocusEditorText(() => setFocused(true));
    editor.onDidBlurEditorText(() => setFocused(false));
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-md border bg-background transition-shadow',
        focused && 'ring-2 ring-ring ring-offset-2 ring-offset-background',
        className
      )}
      style={{ height }}
      aria-label={rest['aria-label']}
    >
      {!value && placeholder ? (
        <pre className="pointer-events-none absolute left-[62px] top-[6px] z-10 whitespace-pre-wrap font-mono text-[13px] leading-[19px] text-muted-foreground/60">
          {placeholder}
        </pre>
      ) : null}
      <MonacoEditor
        height="100%"
        language={language}
        value={value}
        theme={dark ? 'vs-dark' : 'light'}
        onChange={(next: string | undefined) => onChange(next ?? '')}
        onMount={handleMount}
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          lineHeight: 19,
          tabSize: 2,
          wordWrap: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          formatOnPaste: true,
          renderLineHighlight: 'line',
          padding: { top: 6, bottom: 6 },
          scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, alwaysConsumeMouseWheel: false },
          // Inside a long settings page the wheel should scroll the page once the editor runs out.
          fixedOverflowWidgets: true,
        }}
      />
    </div>
  );
}
