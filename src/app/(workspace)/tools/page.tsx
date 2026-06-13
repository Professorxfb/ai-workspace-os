'use client';

import { useState } from 'react';
import { Globe, Youtube, Github, Sparkles, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Markdown } from '@/components/chat/markdown';
import { toast } from 'sonner';

export default function ToolsPage() {
  const [url, setUrl] = useState('');
  const [action, setAction] = useState('summarize');
  const [output, setOutput] = useState('');
  const [running, setRunning] = useState(false);

  const [ytUrl, setYtUrl] = useState('');
  const [ytAction, setYtAction] = useState('summary');
  const [ytOutput, setYtOutput] = useState('');
  const [ytRunning, setYtRunning] = useState(false);

  const [ghRepo, setGhRepo] = useState('');
  const [ghAction, setGhAction] = useState('overview');
  const [ghOutput, setGhOutput] = useState('');
  const [ghRunning, setGhRunning] = useState(false);

  const stream = async (endpoint: string, body: any, onChunk: (d: string) => void) => {
    setRunning(true);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.body) {
      const e = await res.json();
      toast.error(e.error || 'Failed');
      setRunning(false);
      return;
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const line of dec.decode(value).split('\n\n')) {
        if (!line.startsWith('data: ')) continue;
        try {
          const j = JSON.parse(line.slice(6));
          if (j.type === 'content') onChunk(j.delta);
          if (j.type === 'error') toast.error(j.error);
        } catch {}
      }
    }
    setRunning(false);
  };

  const runUrl = () => stream('/api/tools/url', { url, action }, (d) => setOutput((o) => o + d)).then(() => {});
  const runYt = () =>
    stream('/api/tools/youtube', { url: ytUrl, action: ytAction }, (d) => setYtOutput((o) => o + d)).then(() => {});
  const runGh = () =>
    stream('/api/tools/github', { repo: ghRepo, action: ghAction }, (d) => setGhOutput((o) => o + d)).then(() => {});

  const download = (text: string, filename: string) => {
    const blob = new Blob([text], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="h-6 w-6" /> Tools
        </h1>
        <p className="text-sm text-muted-foreground">Summarize websites, YouTube videos, and GitHub repos.</p>
      </div>

      <div className="flex-1 overflow-hidden p-6">
        <Tabs defaultValue="url">
          <TabsList>
            <TabsTrigger value="url">
              <Globe className="mr-1 h-3 w-3" /> Website
            </TabsTrigger>
            <TabsTrigger value="youtube">
              <Youtube className="mr-1 h-3 w-3" /> YouTube
            </TabsTrigger>
            <TabsTrigger value="github">
              <Github className="mr-1 h-3 w-3" /> GitHub
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="space-y-3">
            <Card className="space-y-3 p-4">
              <div>
                <Label>URL</Label>
                <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/article" />
              </div>
              <div>
                <Label>Action</Label>
                <Select value={action} onValueChange={setAction}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="summarize">Summarize</SelectItem>
                    <SelectItem value="extract">Extract key points</SelectItem>
                    <SelectItem value="rewrite">Rewrite</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={runUrl} disabled={running || !url.trim()}>
                {running ? 'Processing...' : 'Run'}
              </Button>
            </Card>
            {output && (
              <Card className="p-4">
                <div className="mb-2 flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => download(output, 'summary.md')}>
                    <Download className="mr-1 h-3 w-3" /> Download
                  </Button>
                </div>
                <Markdown content={output} />
              </Card>
            )}
          </TabsContent>

          <TabsContent value="youtube" className="space-y-3">
            <Card className="space-y-3 p-4">
              <div>
                <Label>YouTube URL</Label>
                <Input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
              </div>
              <div>
                <Label>Action</Label>
                <Select value={ytAction} onValueChange={setYtAction}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="summary">Summary</SelectItem>
                    <SelectItem value="transcript">Clean transcript</SelectItem>
                    <SelectItem value="chapters">Chapters</SelectItem>
                    <SelectItem value="keypoints">Key points</SelectItem>
                    <SelectItem value="blog">Blog post</SelectItem>
                    <SelectItem value="thread">Twitter thread</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={runYt} disabled={ytRunning || !ytUrl.trim()}>
                {ytRunning ? 'Processing...' : 'Run'}
              </Button>
            </Card>
            {ytOutput && (
              <Card className="p-4">
                <div className="mb-2 flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => download(ytOutput, 'youtube.md')}>
                    <Download className="mr-1 h-3 w-3" /> Download
                  </Button>
                </div>
                <Markdown content={ytOutput} />
              </Card>
            )}
          </TabsContent>

          <TabsContent value="github" className="space-y-3">
            <Card className="space-y-3 p-4">
              <div>
                <Label>Repo (owner/name or full URL)</Label>
                <Input value={ghRepo} onChange={(e) => setGhRepo(e.target.value)} placeholder="vercel/next.js" />
              </div>
              <div>
                <Label>Action</Label>
                <Select value={ghAction} onValueChange={setGhAction}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overview">Overview</SelectItem>
                    <SelectItem value="structure">Project structure</SelectItem>
                    <SelectItem value="readme">Rewrite README</SelectItem>
                    <SelectItem value="issues">Suggest issues</SelectItem>
                    <SelectItem value="code-review">Code review</SelectItem>
                    <SelectItem value="tech-stack">Tech stack</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={runGh} disabled={ghRunning || !ghRepo.trim()}>
                {ghRunning ? 'Processing...' : 'Run'}
              </Button>
            </Card>
            {ghOutput && (
              <Card className="p-4">
                <Markdown content={ghOutput} />
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
