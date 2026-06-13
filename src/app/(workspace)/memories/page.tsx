'use client';

import { useEffect, useState, useCallback } from 'react';
import { Brain, Plus, Trash2, Search, Tag, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

type Memory = {
  id: string;
  content: string;
  category: 'preference' | 'fact' | 'instruction' | 'context' | 'skill';
  importance: number;
  source: 'manual' | 'auto' | 'conversation';
  tags: string[];
  created_at: string;
};

const CATEGORIES = [
  { value: 'preference', label: 'Preference', color: 'bg-blue-500/10 text-blue-500' },
  { value: 'fact', label: 'Fact', color: 'bg-green-500/10 text-green-500' },
  { value: 'instruction', label: 'Instruction', color: 'bg-orange-500/10 text-orange-500' },
  { value: 'context', label: 'Context', color: 'bg-purple-500/10 text-purple-500' },
  { value: 'skill', label: 'Skill', color: 'bg-pink-500/10 text-pink-500' },
];

export default function MemoriesPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ content: '', category: 'context', importance: 5, tags: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (category !== 'all') params.set('category', category);
    const res = await fetch(`/api/memories?${params}`);
    if (res.ok) {
      const data = await res.json();
      setMemories(data.memories || []);
    }
    setLoading(false);
  }, [search, category]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: form.content,
        category: form.category,
        importance: form.importance,
        tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    });
    if (res.ok) {
      toast.success('Memory saved');
      setOpen(false);
      setForm({ content: '', category: 'context', importance: 5, tags: '' });
      load();
    } else {
      toast.error('Failed to save memory');
    }
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/memories?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Deleted');
      load();
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Brain className="h-6 w-6" /> Memory
          </h1>
          <p className="text-sm text-muted-foreground">
            Long-term facts and context the AI will remember in every conversation.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Memory
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Memory</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Content</Label>
                <Textarea
                  rows={4}
                  placeholder="I prefer concise answers in bullet points"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Importance (1-10)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={form.importance}
                    onChange={(e) => setForm({ ...form, importance: parseInt(e.target.value) || 5 })}
                  />
                </div>
              </div>
              <div>
                <Label>Tags (comma separated)</Label>
                <Input
                  placeholder="work, writing, technical"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create} disabled={!form.content.trim()}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2 border-b px-6 py-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search memories..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ScrollArea className="flex-1 p-6">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : memories.length === 0 ? (
          <Card className="p-12 text-center">
            <Brain className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No memories yet</h3>
            <p className="text-sm text-muted-foreground">
              Add your first memory to make the AI remember your preferences and context.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3">
            {memories.map((m) => {
              const cat = CATEGORIES.find((c) => c.value === m.category);
              return (
                <Card key={m.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-sm leading-relaxed">{m.content}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge className={cat?.color}>{cat?.label}</Badge>
                        <Badge variant="outline" className="gap-1">
                          <Star className="h-3 w-3" /> {m.importance}/10
                        </Badge>
                        {m.tags.map((t) => (
                          <Badge key={t} variant="secondary" className="gap-1">
                            <Tag className="h-3 w-3" /> {t}
                          </Badge>
                        ))}
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => remove(m.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
