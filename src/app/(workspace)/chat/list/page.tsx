'use client';
import * as React from 'react';
import Link from 'next/link';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Pin, Star, Search, Trash2, Plus, Folder } from 'lucide-react';
import { timeAgo } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface Conv { id: string; title: string; model: string; is_pinned: boolean; is_favorite: boolean; last_message_at: string | null; folder_id: string | null; total_messages: number; }

export default function ChatListPage() {
  const supabase = createBrowserSupabase();
  const router = useRouter();
  const [convs, setConvs] = React.useState<Conv[]>([]);
  const [q, setQ] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    const r = await fetch('/api/conversations');
    const j = await r.json();
    setConvs(j.conversations ?? []);
    setLoading(false);
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const filtered = convs.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const pinned = filtered.filter((c) => c.is_pinned);
  const regular = filtered.filter((c) => !c.is_pinned);

  const toggle = async (id: string, patch: any) => {
    await fetch(`/api/conversations/${id}`, { method: 'PATCH', body: JSON.stringify(patch), headers: { 'Content-Type': 'application/json' } });
    load();
  };
  const del = async (id: string) => {
    if (!confirm('Delete this chat?')) return;
    await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
    toast.success('Deleted');
    load();
  };

  return (
    <div className="container max-w-4xl py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Your chats</h1>
        <Button asChild className="gradient-bg text-white"><Link href="/chat"><Plus className="h-4 w-4 mr-1" />New chat</Link></Button>
      </div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats…" className="pl-9" />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <>
          {pinned.length > 0 && (
            <Section title="Pinned">
              {pinned.map((c) => <Row key={c.id} c={c} onToggle={toggle} onDel={del} />)}
            </Section>
          )}
          <Section title="All chats">
            {regular.length === 0 ? (
              <p className="text-sm text-muted-foreground">No chats yet.</p>
            ) : regular.map((c) => <Row key={c.id} c={c} onToggle={toggle} onDel={del} />)}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{title}</h2>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Row({ c, onToggle, onDel }: { c: Conv; onToggle: (id: string, p: any) => void; onDel: (id: string) => void }) {
  return (
    <div className="group flex items-center gap-2 rounded-md px-3 py-2 hover:bg-accent">
      <Link href={`/chat?id=${c.id}`} className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{c.title}</p>
        <p className="text-xs text-muted-foreground">{c.model} · {c.total_messages ?? 0} msgs · {c.last_message_at ? timeAgo(c.last_message_at) : '—'}</p>
      </Link>
      <Button size="icon" variant="ghost" onClick={() => onToggle(c.id, { is_pinned: !c.is_pinned })}><Pin className={c.is_pinned ? 'h-4 w-4 fill-current' : 'h-4 w-4'} /></Button>
      <Button size="icon" variant="ghost" onClick={() => onToggle(c.id, { is_favorite: !c.is_favorite })}><Star className={c.is_favorite ? 'h-4 w-4 fill-current text-amber-500' : 'h-4 w-4'} /></Button>
      <Button size="icon" variant="ghost" onClick={() => onDel(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    </div>
  );
}
