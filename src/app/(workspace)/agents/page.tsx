'use client';

import { useEffect, useState, useCallback } from 'react';
import { Bot, Search, Play, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Markdown } from '@/components/chat/markdown';

type Agent = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  icon?: string;
  tags: string[];
  is_builtin: boolean;
  use_count: number;
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<Agent | null>(null);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/agents');
    if (res.ok) {
      const data = await res.json();
      setAgents(data.agents || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async () => {
    if (!active || !input.trim()) return;
    setRunning(true);
    setOutput('');
    try {
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentSlug: active.slug, input }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Failed to run agent');
        setRunning(false);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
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
    } catch (e) {
      toast.error(String(e));
    }
    setRunning(false);
  };

  const filtered = agents.filter(
    (a) =>
      !search ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Bot className="h-6 w-6" /> AI Agents
        </h1>
        <p className="text-sm text-muted-foreground">
          Specialized AI workers for specific jobs. Each agent has its own expertise, format, and guardrails.
        </p>
      </div>

      <div className="border-b px-6 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search agents..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <ScrollArea className="flex-1 p-6">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <Card key={a.id} className="group p-4 transition hover:border-primary/50">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold">{a.name}</h3>
                    {a.is_builtin && <Badge variant="secondary" className="mt-1 text-[10px]">Built-in</Badge>}
                    <p className="mt-1 text-xs text-muted-foreground">{a.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {a.tags.slice(0, 3).map((t) => (
                        <Badge key={t} variant="outline" className="text-[10px]">
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] text-muted-foreground">Used {a.use_count} times</p>
                  </div>
                </div>
                <Button className="mt-3 w-full" size="sm" onClick={() => setActive(a)}>
                  <Play className="mr-2 h-3 w-3" /> Run Agent
                </Button>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>

      {active && (
        <Dialog open onOpenChange={() => !running && setActive(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" /> {active.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{active.description}</p>
              <div>
                <Label>Input</Label>
                <Textarea
                  rows={4}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="What should the agent do?"
                />
              </div>
              <Button onClick={run} disabled={running || !input.trim()} className="w-full">
                {running ? 'Running...' : 'Run'}
              </Button>
              {output && (
                <Card className="max-h-96 overflow-y-auto p-4">
                  <Markdown content={output} />
                </Card>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
