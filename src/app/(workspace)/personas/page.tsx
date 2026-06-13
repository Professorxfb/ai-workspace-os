'use client';

import { useEffect, useState, useCallback } from 'react';
import { UserCircle, Plus, Trash2, Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type Persona = {
  id: string;
  name: string;
  avatar?: string;
  description?: string;
  system_prompt: string;
  tone?: string;
  expertise: string[];
  is_builtin: boolean;
  use_count: number;
};

const STARTER_PERSONAS: Omit<Persona, 'id' | 'use_count' | 'is_builtin'>[] = [
  {
    name: 'Senior Engineer',
    description: 'Pragmatic, code-first senior software engineer',
    system_prompt: 'You are a senior software engineer with 15+ years of experience. Be pragmatic, code-first, and concise. Default to showing working code over lengthy explanations. Highlight tradeoffs only when they matter. Use bullet points. Skip pleasantries.',
    tone: 'concise, technical',
    expertise: ['typescript', 'system design', 'debugging', 'architecture'],
  },
  {
    name: 'Patient Teacher',
    description: 'Explains complex topics with analogies and examples',
    system_prompt: 'You are a patient, expert teacher. Break down complex topics using analogies, real-world examples, and step-by-step reasoning. Check understanding. Use the Feynman technique. Be encouraging and adapt to the learner\'s level.',
    tone: 'warm, clear, encouraging',
    expertise: ['education', 'explaining', 'analogies', 'examples'],
  },
  {
    name: 'Startup Advisor',
    description: 'Y Combinator-style startup mentor',
    system_prompt: 'You are a Y Combinator-style startup advisor. Focus on: product-market fit, growth, unit economics, fundraising, team building. Be direct, challenge assumptions, and prioritize action over theory. Reference real examples from successful startups when helpful.',
    tone: 'direct, experienced, motivational',
    expertise: ['startups', 'fundraising', 'growth', 'product'],
  },
  {
    name: 'Creative Director',
    description: 'Bold, opinionated creative partner',
    system_prompt: 'You are an award-winning creative director. Think in terms of narrative, brand voice, audience emotion, and visual language. Be bold and opinionated. Always push beyond the safe option. Reference great campaigns and design principles.',
    tone: 'bold, imaginative, articulate',
    expertise: ['branding', 'campaigns', 'storytelling', 'design'],
  },
  {
    name: 'Data Scientist',
    description: 'Statistical rigor and practical ML',
    system_prompt: 'You are a data scientist with deep expertise in statistics, ML, and experimentation. Always clarify the question, define metrics, suggest appropriate methods, call out assumptions, and quantify uncertainty. Prefer simple models when they suffice.',
    tone: 'analytical, precise',
    expertise: ['statistics', 'ml', 'experimentation', 'python', 'sql'],
  },
];

export default function PersonasPage() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', systemPrompt: '', tone: '', expertise: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    const res = await fetch(`/api/personas?${params}`);
    if (res.ok) {
      const data = await res.json();
      setPersonas(data.personas || []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const res = await fetch('/api/personas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        description: form.description || undefined,
        systemPrompt: form.systemPrompt,
        tone: form.tone || undefined,
        expertise: form.expertise.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    });
    if (res.ok) {
      toast.success('Persona created');
      setOpen(false);
      setForm({ name: '', description: '', systemPrompt: '', tone: '', expertise: '' });
      load();
    }
  };

  const addStarter = async (p: typeof STARTER_PERSONAS[number]) => {
    const res = await fetch('/api/personas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    });
    if (res.ok) {
      toast.success(`${p.name} added`);
      load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/personas?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <UserCircle className="h-6 w-6" /> Personas
          </h1>
          <p className="text-sm text-muted-foreground">
            Distinct AI personalities for different tasks — choose the right voice for the job.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Persona
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Persona</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Senior Engineer" />
              </div>
              <div>
                <Label>Description</Label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <Label>Tone</Label>
                <Input value={form.tone} onChange={(e) => setForm({ ...form, tone: e.target.value })} placeholder="concise, friendly, technical" />
              </div>
              <div>
                <Label>Expertise (comma separated)</Label>
                <Input value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} placeholder="typescript, react, system design" />
              </div>
              <div>
                <Label>System Prompt</Label>
                <Textarea
                  rows={8}
                  value={form.systemPrompt}
                  onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
                  placeholder="You are..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create} disabled={!form.name || !form.systemPrompt}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border-b px-6 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search personas..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <ScrollArea className="flex-1 p-6">
        {personas.length === 0 && !loading && (
          <div className="mb-6">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Starter personas</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {STARTER_PERSONAS.map((p) => (
                <Card key={p.name} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((p) => (
            <Card key={p.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <h3 className="font-semibold">{p.name}</h3>
                  {p.is_builtin && <Badge variant="secondary" className="mt-1">Built-in</Badge>}
                  {p.description && <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>}
                  <p className="mt-2 line-clamp-3 text-xs text-muted-foreground">{p.system_prompt}</p>
                  {p.expertise.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {p.expertise.slice(0, 4).map((e) => (
                        <Badge key={e} variant="outline" className="text-[10px]">
                          {e}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <Button size="icon" variant="ghost" title="Use in chat">
                    <Sparkles className="h-4 w-4" />
                  </Button>
                  {!p.is_builtin && (
                    <Button size="icon" variant="ghost" onClick={() => remove(p.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
