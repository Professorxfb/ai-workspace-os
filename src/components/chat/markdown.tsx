'use client';
import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

function CodeBlock({ language, value }: { language: string; value: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="group relative my-4">
      <div className="flex items-center justify-between bg-zinc-900 text-zinc-400 text-xs px-3 py-1.5 rounded-t-lg border border-b-0 border-zinc-800">
        <span>{language || 'code'}</span>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6 text-zinc-400 hover:text-white"
          onClick={() => {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        </Button>
      </div>
      <SyntaxHighlighter language={language || 'text'} style={oneDark as any} customStyle={{ margin: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0, border: '1px solid #27272a' }}>
        {value}
      </SyntaxHighlighter>
    </div>
  );
}

export function Markdown({ children, content, className }: { children?: string; content?: string; className?: string }) {
  const text = content ?? children ?? '';
  return (
    <div className={`prose dark:prose-invert max-w-none ${className ?? ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
        rehypePlugins={[rehypeRaw, rehypeKatex, rehypeSlug]}
        components={{
          code(props: any) {
            const { inline, className: cls, children } = props;
            const match = /language-(\w+)/.exec(cls || '');
            const value = String(children).replace(/\n$/, '');
            if (!inline && match) return <CodeBlock language={match[1]} value={value} />;
            return <code className={cls}>{children}</code>;
          },
          pre({ children }: any) {
            // children already wrapped in CodeBlock
            return <>{children}</>;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
