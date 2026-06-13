'use client';

import { useState } from 'react';
import { Microscope, Sparkles, ExternalLink, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Markdown } from '@/components/chat/markdown';

type Source = { title: string; url: string; snippet: string };

export default function ResearchPage() {
  const [query, setQuery] = useState('');
  const [depth, setDepth] = useState<'quick' | 'standard' | 'deep'>('standard');
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [progress, setProgress] = useState('');

  const start = async () => {
    if (!query.trim()) return;
    setRunning(true);
    setReport('');
    setSources([]);
    setProgress('Starting research...');
    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, depth }),
      });
      if (!res.body) {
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
            if (j.type === 'progress') {
              if (j.step === 'searching') setProgress('Searching the web...');
              else if (j.step === 'fetched') setProgress(`Reading source ${j.index}/${j.total}...`);
            } else if (j.type === 'sources') {
              setSources(j.sources || []);
              setProgress('Synthesizing report...');
            } else if (j.type === 'content') {
              setReport((r) => r + j.delta);
            } else if (j.type === 'finish') {
              setProgress('Done');
            }
          } catch {}
        }
      }
    } catch (e) {
      setProgress(`Error: ${e}`);
    }
    setRunning(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Microscope className="h-6 w-6" /> Deep Research
        </h1>
        <p className="text-sm text-muted-foreground">
          AI-powered research that searches the web, reads sources, and synthesizes a full report.
        </p>
      </div>

      <div className="space-y-3 border-b p-6">
        <Textarea
          rows={3}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What would you like to research? e.g. 'Latest developments in AI agents and autonomous workflows 2026'"
        />
        <div className="flex items-end justify-between gap-3">
          <div className="w-48">
            <Label>Depth</Label>
            <Select value={depth} onValueChange={(v: any) => setDepth(v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quick">Quick (4 sources)</SelectItem>
                <SelectItem value="standard">Standard (8 sources)</SelectItem>
                <SelectItem value="deep">Deep (all sources, long report)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={start} disabled={running || !query.trim()} size="lg">
            <Sparkles className="mr-2 h-4 w-4" />
            {running ? 'Researching...' : 'Start Research'}
          </Button>
        </div>
        {progress && <p className="text-sm text-muted-foreground">{progress}</p>}
      </div>

      <div className="grid flex-1 grid-cols-1 gap-6 overflow-hidden p-6 lg:grid-cols-3">
        <ScrollArea className="lg:col-span-2">
          {report ? (
            <Card className="p-6">
              <Markdown content={report} />
            </Card>
          ) : (
            <Card className="flex h-64 items-center justify-center p-6 text-muted-foreground">
              {running ? 'Working on it...' : 'Your research report will appear here.'}
            </Card>
          )}
        </ScrollArea>
        <ScrollArea className="lg:col-span-1">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <History className="h-4 w-4" /> Sources ({sources.length})
          </h2>
          <div className="space-y-2">
            {sources.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noreferrer" className="block rounded border p-3 text-sm transition hover:border-primary/50">
                <div className="flex items-start gap-2">
                  <Badge variant="outline">{i + 1}</Badge>
                  <div className="flex-1">
                    <p className="font-medium">{s.title}</p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{s.snippet}</p>
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-primary">
                      <ExternalLink className="h-3 w-3" /> {s.url}
                    </p>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
