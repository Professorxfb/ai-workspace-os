'use client';
import * as React from 'react';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BookOpen, Plus, Upload, FileText, Globe, Youtube, Github, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function KnowledgeBasePage() {
  const supabase = createBrowserSupabase();
  const [kbs, setKbs] = React.useState<any[]>([]);
  const [name, setName] = React.useState('');
  const [creating, setCreating] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [active, setActive] = React.useState<string | null>(null);
  const [documents, setDocuments] = React.useState<any[]>([]);
  const [url, setUrl] = React.useState('');

  const load = React.useCallback(async () => {
    const { data } = await supabase.from('knowledge_bases').select('*').order('updated_at', { ascending: false });
    setKbs(data ?? []);
  }, [supabase]);

  React.useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from('knowledge_bases').insert({ user_id: user.id, name }).select().single();
    setCreating(false);
    if (error) toast.error(error.message);
    else { toast.success('Knowledge base created'); setName(''); load(); setActive(data.id); loadDocs(data.id); }
  };

  const loadDocs = async (kbId: string) => {
    const { data } = await supabase.from('documents').select('*').eq('kb_id', kbId).order('created_at', { ascending: false });
    setDocuments(data ?? []);
  };

  React.useEffect(() => { if (active) loadDocs(active); }, [active]);

  const uploadFile = async (file: File) => {
    if (!active) { toast.error('Pick a knowledge base first'); return; }
    const form = new FormData();
    form.append('file', file);
    form.append('filename', file.name);
    form.append('mimeType', file.type);
    form.append('extract', 'true');
    // Step 1: upload to storage
    const r = await fetch('/api/files', { method: 'POST', body: form });
    if (!r.ok) { toast.error('Upload failed'); return; }
    const { attachment } = await r.json();
    // Step 2: ingest for RAG
    const res = await fetch('/api/knowledge/ingest', { method: 'POST', body: JSON.stringify({ kbId: active, attachmentId: attachment.id }), headers: { 'Content-Type': 'application/json' } });
    if (!res.ok) { const j = await res.json(); toast.error(j.error ?? 'Ingest failed'); return; }
    toast.success('Document added to knowledge base');
    loadDocs(active);
  };

  const ingestUrl = async (src: 'web' | 'youtube' | 'github') => {
    if (!active || !url) { toast.error('Pick a KB and enter a URL'); return; }
    const r = await fetch('/api/knowledge/ingest-url', { method: 'POST', body: JSON.stringify({ kbId: active, url, source: src }), headers: { 'Content-Type': 'application/json' } });
    if (!r.ok) { const j = await r.json(); toast.error(j.error ?? 'Failed'); return; }
    toast.success('Added');
    setUrl(''); loadDocs(active);
  };

  return (
    <div className="container max-w-6xl py-8">
      <div className="flex items-center gap-3 mb-6">
        <BookOpen className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Knowledge base</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* KB list */}
        <div>
          <Card>
            <CardHeader><CardTitle className="text-base">Collections</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="flex gap-2">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection name" />
                <Button onClick={create} disabled={creating} size="sm" className="gradient-bg text-white"><Plus className="h-4 w-4" /></Button>
              </div>
              <div className="space-y-1">
                {kbs.map((k) => (
                  <button key={k.id} onClick={() => setActive(k.id)} className={`w-full text-left rounded-md px-3 py-2 text-sm ${active === k.id ? 'bg-accent' : 'hover:bg-accent/50'}`}>
                    <p className="font-medium">{k.name}</p>
                    <p className="text-xs text-muted-foreground">{k.total_documents ?? 0} docs · {k.total_chunks ?? 0} chunks</p>
                  </button>
                ))}
                {kbs.length === 0 && <p className="text-xs text-muted-foreground">No collections yet.</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active KB */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Documents</CardTitle>
              <CardDescription>Upload files or import from web, YouTube, GitHub.</CardDescription>
            </CardHeader>
            <CardContent>
              {!active ? (
                <p className="text-sm text-muted-foreground">Select or create a collection to start.</p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); }} accept=".pdf,.docx,.txt,.md" />
                    <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-1" />Upload PDF / DOCX / TXT / MD</Button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a URL…" className="flex-1 min-w-[200px]" />
                    <Button size="sm" variant="outline" onClick={() => ingestUrl('web')}><Globe className="h-4 w-4 mr-1" />Web</Button>
                    <Button size="sm" variant="outline" onClick={() => ingestUrl('youtube')}><Youtube className="h-4 w-4 mr-1" />YouTube</Button>
                    <Button size="sm" variant="outline" onClick={() => ingestUrl('github')}><Github className="h-4 w-4 mr-1" />GitHub</Button>
                  </div>

                  <div className="space-y-1">
                    {documents.map((d) => (
                      <div key={d.id} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                        <FileText className="h-4 w-4" />
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-medium">{d.title}</p>
                          <p className="text-xs text-muted-foreground">{d.source} · {d.total_chunks} chunks · {d.status}</p>
                        </div>
                      </div>
                    ))}
                    {documents.length === 0 && <p className="text-xs text-muted-foreground">No documents yet.</p>}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
