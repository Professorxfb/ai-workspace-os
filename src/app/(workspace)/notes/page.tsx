'use client';

import { useEffect, useState, useCallback } from 'react';
import { FileText, Plus, Trash2, Search, Pin, Star, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

type Note = {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'document' | 'snippet' | 'list' | 'journal';
  tags: string[];
  is_pinned: boolean;
  is_favorite: boolean;
  word_count: number;
  created_at: string;
  updated_at: string;
};

const TYPES: { value: Note['type']; label: string }[] = [
  { value: 'note', label: 'Note' },
  { value: 'document', label: 'Document' },
  { value: 'snippet', label: 'Snippet' },
  { value: 'list', label: 'List' },
  { value: 'journal', label: 'Journal' },
];

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const [type, setType] = useState<string>('all');

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (type !== 'all') params.set('type', type);
    const res = await fetch(`/api/notes?${params}`);
    if (res.ok) {
      const data = await res.json();
      setNotes(data.notes || []);
    }
  }, [search, type]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Untitled', content: '', type: 'note' }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotes([data.note, ...notes]);
      setActive(data.note);
    }
  };

  const save = async () => {
    if (!active) return;
    const res = await fetch('/api/notes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: active.id, title: active.title, content: active.content, tags: active.tags }),
    });
    if (res.ok) {
      toast.success('Saved');
      load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/notes?id=${id}`, { method: 'DELETE' });
    if (active?.id === id) setActive(null);
    load();
  };

  return (
    <div className="flex h-full">
      <div className="flex w-72 flex-col border-r">
        <div className="flex items-center justify-between border-b p-3">
          <h2 className="flex items-center gap-2 font-semibold">
            <FileText className="h-4 w-4" /> Notes
          </h2>
          <Button size="sm" onClick={create}>
            <Plus className="h-3 w-3" />
          </Button>
        </div>
        <div className="border-b p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="h-8 pl-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge
              variant={type === 'all' ? 'default' : 'outline'}
              className="cursor-pointer text-[10px]"
              onClick={() => setType('all')}
            >
              All
            </Badge>
            {TYPES.map((t) => (
              <Badge
                key={t.value}
                variant={type === t.value ? 'default' : 'outline'}
                className="cursor-pointer text-[10px]"
                onClick={() => setType(t.value)}
              >
                {t.label}
              </Badge>
            ))}
          </div>
        </div>
        <ScrollArea className="flex-1">
          {notes.map((n) => (
            <button
              key={n.id}
              onClick={() => setActive(n)}
              className={`block w-full border-b p-3 text-left text-sm transition hover:bg-muted/50 ${
                active?.id === n.id ? 'bg-muted' : ''
              }`}
            >
              <div className="flex items-center gap-1">
                {n.is_pinned && <Pin className="h-3 w-3 text-yellow-500" />}
                {n.is_favorite && <Star className="h-3 w-3 text-yellow-500" />}
                <p className="truncate font-medium">{n.title || 'Untitled'}</p>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {n.content.slice(0, 60) || 'Empty'}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {formatDistanceToNow(new Date(n.updated_at), { addSuffix: true })}
              </p>
            </button>
          ))}
        </ScrollArea>
      </div>

      <div className="flex-1 overflow-hidden">
        {!active ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <div className="text-center">
              <FileText className="mx-auto h-12 w-12" />
              <p className="mt-2">Select a note or create a new one</p>
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2 border-b p-3">
              <Input
                value={active.title}
                onChange={(e) => setActive({ ...active, title: e.target.value })}
                className="border-none text-lg font-semibold shadow-none focus-visible:ring-0"
              />
              <Button size="sm" onClick={save}>
                <Save className="mr-2 h-3 w-3" /> Save
              </Button>
              <Button size="icon" variant="ghost" onClick={() => remove(active.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              value={active.content}
              onChange={(e) => setActive({ ...active, content: e.target.value })}
              placeholder="Start writing..."
              className="flex-1 resize-none border-none p-6 font-mono text-sm shadow-none focus-visible:ring-0"
            />
            <div className="border-t px-3 py-2 text-xs text-muted-foreground">
              {active.content.split(/\s+/).filter(Boolean).length} words · Updated{' '}
              {formatDistanceToNow(new Date(active.updated_at), { addSuffix: true })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
