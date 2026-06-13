'use client';

import { useEffect, useState, useCallback } from 'react';
import { Library, Plus, Trash2, Search, Copy, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type Prompt = {
  id: string;
  title: string;
  description?: string;
  content: string;
  category?: string;
  tags: string[];
  variables: string[];
  use_count: number;
  is_public: boolean;
  created_at: string;
};

const STARTER_PROMPTS: Omit<Prompt, 'id' | 'created_at' | 'use_count'>[] = [
  {
    title: 'Code Reviewer',
    description: 'Detailed, security-focused code review',
    content: 'Review the following {{language}} code for: bugs, security issues, performance, readability, and best practices. Be specific with line numbers and provide fixed code examples.\n\n```{{language}}\n{{code}}\n```',
    category: 'coding',
    tags: ['code', 'review'],
    variables: ['language', 'code'],
    is_public: true,
  },
  {
    title: 'Blog Post Writer',
    description: 'SEO-optimized long-form blog post',
    content: 'Write a {{wordCount}}-word SEO-optimized blog post about "{{topic}}". Target audience: {{audience}}. Include: catchy title (H1), meta description, intro hook, 5-7 H2 sections, bullet points, examples, conclusion with CTA. Use conversational tone and include statistics where relevant.',
    category: 'writing',
    tags: ['blog', 'seo', 'content'],
    variables: ['topic', 'wordCount', 'audience'],
    is_public: true,
  },
  {
    title: 'Email Responder',
    description: 'Professional email replies',
    content: 'Write a professional email response. Tone: {{tone}}. Context: {{context}}. Key points to address: {{points}}. Keep it concise and clear.',
    category: 'writing',
    tags: ['email', 'communication'],
    variables: ['tone', 'context', 'points'],
    is_public: true,
  },
  {
    title: 'YouTube Script',
    description: 'Engaging video script with hooks',
    content: 'Write a {{duration}}-minute YouTube video script on "{{topic}}". Include: attention-grabbing hook (first 15s), intro tease, 3-5 main sections with b-roll suggestions, callback to intro, and strong CTA. Add [VISUAL CUE] and [B-ROLL] markers throughout.',
    category: 'content',
    tags: ['youtube', 'video', 'script'],
    variables: ['topic', 'duration'],
    is_public: true,
  },
  {
    title: 'Data Analyst',
    description: 'Insights from any dataset',
    content: 'Analyze the following data and provide: 1) Top 5 key insights 2) Anomalies and outliers 3) Trends and patterns 4) Actionable recommendations 5) Suggested visualizations. Be specific and back claims with numbers.\n\nData:\n{{data}}',
    category: 'analysis',
    tags: ['data', 'analysis'],
    variables: ['data'],
    is_public: true,
  },
  {
    title: 'Translator (Contextual)',
    description: 'Preserves tone and nuance',
    content: 'Translate the following text from {{sourceLang}} to {{targetLang}}. Preserve tone, idioms, and cultural nuance. Provide a literal translation and a natural translation. Add pronunciation guide for difficult words.\n\n{{text}}',
    category: 'utility',
    tags: ['translation', 'language'],
    variables: ['sourceLang', 'targetLang', 'text'],
    is_public: true,
  },
  {
    title: 'Meeting Notes → Actions',
    description: 'Convert transcript to structured notes',
    content: 'Convert the following meeting transcript into structured notes with: 1) Meeting summary (2-3 sentences) 2) Key discussion points 3) Decisions made 4) Action items (with owner and due date) 5) Open questions. Format as Markdown.\n\n{{transcript}}',
    category: 'productivity',
    tags: ['meeting', 'notes', 'productivity'],
    variables: ['transcript'],
    is_public: true,
  },
  {
    title: 'SQL Query Helper',
    description: 'Generate and optimize SQL',
    content: 'Help with a SQL query. Database: {{db}}. Goal: {{goal}}. Schema info: {{schema}}. 1) Write the query 2) Explain what it does step by step 3) Suggest indexes for optimization 4) Note any potential issues.',
    category: 'coding',
    tags: ['sql', 'database'],
    variables: ['db', 'goal', 'schema'],
    is_public: true,
  },
];

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [runOpen, setRunOpen] = useState<Prompt | null>(null);
  const [form, setForm] = useState({ title: '', description: '', content: '', category: '', tags: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    const res = await fetch(`/api/prompts?${params}`);
    if (res.ok) {
      const data = await res.json();
      setPrompts(data.prompts || []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const res = await fetch('/api/prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title,
        description: form.description || undefined,
        content: form.content,
        category: form.category || undefined,
        tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    });
    if (res.ok) {
      toast.success('Prompt saved');
      setOpen(false);
      setForm({ title: '', description: '', content: '', category: '', tags: '' });
      load();
    }
  };

  const addStarter = async (p: typeof STARTER_PROMPTS[number]) => {
    const res = await fetch('/api/prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    });
    if (res.ok) {
      toast.success('Starter prompt added');
      load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/prompts?id=${id}`, { method: 'DELETE' });
    load();
  };

  const copy = (p: Prompt) => {
    navigator.clipboard.writeText(p.content);
    toast.success('Copied to clipboard');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Library className="h-6 w-6" /> Prompt Library
          </h1>
          <p className="text-sm text-muted-foreground">
            Reusable prompts with variables — your secret weapons for consistent output.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Prompt
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Prompt</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Code Reviewer"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What does this prompt do?"
                />
              </div>
              <div>
                <Label>Category</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="coding, writing, productivity..."
                />
              </div>
              <div>
                <Label>Content (use {`{{variable}}`} for inputs)</Label>
                <Textarea
                  rows={8}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Translate the following {{sourceLang}} text to {{targetLang}}: {{text}}"
                />
              </div>
              <div>
                <Label>Tags</Label>
                <Input
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="email, professional, formal"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create} disabled={!form.title || !form.content}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border-b px-6 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search prompts..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <ScrollArea className="flex-1 p-6">
        {prompts.length === 0 && !loading && (
          <div className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Starter library</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {STARTER_PROMPTS.map((p) => (
                <Card key={p.title} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{p.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => addStarter(p)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {prompts.map((p) => (
              <Card key={p.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <h3 className="font-semibold">{p.title}</h3>
                    {p.description && (
                      <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.category && <Badge variant="outline">{p.category}</Badge>}
                      {p.tags.slice(0, 3).map((t) => (
                        <Badge key={t} variant="secondary">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Used {p.use_count} times</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="icon" variant="ghost" onClick={() => copy(p)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setRunOpen(p)}>
                      <Sparkles className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => remove(p.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      {runOpen && <RunPromptDialog prompt={runOpen} onClose={() => setRunOpen(null)} />}
    </div>
  );
}

function RunPromptDialog({ prompt, onClose }: { prompt: Prompt; onClose: () => void }) {
  const [vars, setVars] = useState<Record<string, string>>({});
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);

  const filled = prompt.content.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] || `{{${k}}}`);

  const run = async () => {
    setRunning(true);
    setOutput('');
    const res = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: filled }] }),
    });
    const reader = res.body?.getReader();
    const dec = new TextDecoder();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      const text = dec.decode(value);
      for (const line of text.split('\n\n')) {
        if (!line.startsWith('data: ')) continue;
        try {
          const j = JSON.parse(line.slice(6));
          if (j.type === 'content') setOutput((o) => o + j.delta);
        } catch {}
      }
    }
    setRunning(false);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Run: {prompt.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {prompt.variables.map((v) => (
            <div key={v}>
              <Label>{v}</Label>
              <Textarea
                rows={2}
                value={vars[v] || ''}
                onChange={(e) => setVars({ ...vars, [v]: e.target.value })}
              />
            </div>
          ))}
          <div>
            <Label>Filled prompt</Label>
            <pre className="rounded bg-muted p-3 text-xs whitespace-pre-wrap">{filled}</pre>
          </div>
          <Button onClick={run} disabled={running}>
            {running ? 'Running...' : 'Run'}
          </Button>
          {output && (
            <div className="rounded border bg-muted/50 p-3">
              <Label>Output</Label>
              <pre className="mt-2 whitespace-pre-wrap text-sm">{output}</pre>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
