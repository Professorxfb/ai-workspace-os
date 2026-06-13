'use client';
import * as React from 'react';
import { useEffect, useRef } from 'react';
import { ExternalLink, Code2, FileText, GitBranch, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

export type ArtifactKind = 'html' | 'react' | 'markdown' | 'mermaid' | 'code' | 'svg';

export interface Artifact {
  id?: string;
  kind: ArtifactKind;
  language?: string;
  title?: string;
  content: string;
}

/**
 * Extracts fenced code blocks from a markdown/text blob and returns them as artifacts.
 * Supports ```html, ```react, ```mermaid, ```svg, ```js, ```ts, ```python, etc.
 */
export function extractArtifacts(text: string): Artifact[] {
  const artifacts: Artifact[] = [];
  const re = /```(html|react|jsx|tsx|mermaid|svg|js|ts|javascript|typescript|python|py|css|json|bash|sh)\b[^\n]*\n([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const lang = m[1].toLowerCase();
    const content = m[2];
    const kind: ArtifactKind = (['html', 'react', 'jsx', 'tsx'] as string[]).includes(lang)
      ? (lang === 'html' ? 'html' : 'react')
      : lang === 'mermaid' ? 'mermaid'
      : lang === 'svg' ? 'svg'
      : lang === 'markdown' || lang === 'md' ? 'markdown'
      : 'code';
    artifacts.push({ kind, language: lang, title: kind.toUpperCase(), content });
  }
  return artifacts;
}

function HtmlPreview({ html }: { html: string }) {
  return <iframe srcDoc={html} className="w-full min-h-[400px] rounded-md border bg-white" sandbox="allow-scripts" title="Preview" />;
}

function ReactPreview({ code }: { code: string }) {
  // Lightweight transpile-and-render using Blob + dynamic script tag.
  // For production, swap with esbuild-wasm or Sandpack.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const html = `<!doctype html><html><body><div id="root"></div><script type="module">
      const el = document.getElementById('root');
      try {
        const fn = new Function('React', ${JSON.stringify(transformForPreview(code))});
        fn(React);
      } catch (e) { el.innerText = 'Preview error: ' + e.message; }
    </script></body></html>`;
    ref.current.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.srcdoc = html;
    iframe.className = 'w-full min-h-[400px] rounded-md border bg-white';
    iframe.sandbox.add('allow-scripts');
    ref.current.appendChild(iframe);
  }, [code]);
  return <div ref={ref} />;
}

function transformForPreview(code: string): string {
  return `
    return ({${code}});
  `;
}

function MermaidPreview({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let mounted = true;
    (async () => {
      const mermaid = (await import('mermaid')).default;
      mermaid.initialize({ startOnLoad: false, theme: 'dark' });
      try {
        const { svg } = await mermaid.render('m' + Math.random().toString(36).slice(2), code);
        if (mounted && ref.current) ref.current.innerHTML = svg;
      } catch (e) {
        if (mounted && ref.current) ref.current.innerHTML = `<pre class="text-red-500">${(e as Error).message}</pre>`;
      }
    })();
    return () => { mounted = false; };
  }, [code]);
  return <div ref={ref} className="overflow-auto" />;
}

export function ArtifactCard({ artifact }: { artifact: Artifact }) {
  const [open, setOpen] = React.useState(false);
  const Icon = artifact.kind === 'html' || artifact.kind === 'react' ? Code2 : artifact.kind === 'mermaid' ? GitBranch : artifact.kind === 'markdown' ? FileText : Eye;
  return (
    <div className="my-3 rounded-lg border bg-card">
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Icon className="h-4 w-4" />
          {artifact.title ?? artifact.kind.toUpperCase()} {artifact.language && <span className="text-muted-foreground text-xs">· {artifact.language}</span>}
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
            {open ? 'Code' : <><Eye className="h-3.5 w-3.5 mr-1" />Preview</>}
          </Button>
          {open && artifact.kind === 'html' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const w = window.open('', '_blank');
                if (w) { w.document.write(artifact.content); w.document.close(); }
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      <div className="p-3">
        {open ? (
          artifact.kind === 'html' ? <HtmlPreview html={artifact.content} />
          : artifact.kind === 'react' ? <ReactPreview code={artifact.content} />
          : artifact.kind === 'mermaid' ? <MermaidPreview code={artifact.content} />
          : artifact.kind === 'svg' ? <div dangerouslySetInnerHTML={{ __html: artifact.content }} />
          : <pre className="text-xs overflow-auto"><code>{artifact.content}</code></pre>
        ) : (
          <pre className="text-xs overflow-auto max-h-[280px]"><code>{artifact.content}</code></pre>
        )}
      </div>
    </div>
  );
}
