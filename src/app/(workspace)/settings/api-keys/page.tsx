'use client';

import { useEffect, useState, useCallback } from 'react';
import { Key, Plus, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

type ApiKey = {
  id: string;
  provider: string;
  label: string;
  key_hint: string;
  is_default: boolean;
  last_used_at?: string;
  created_at: string;
  status: string;
};

const PROVIDERS = [
  { value: 'openrouter', label: 'OpenRouter', help: 'Access to Claude, GPT, Gemini, DeepSeek, Qwen via one key' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'gemini', label: 'Google Gemini' },
  { value: 'tokenrouter', label: 'TokenRouter' },
  { value: 'mistral', label: 'Mistral' },
  { value: 'groq', label: 'Groq' },
  { value: 'tavily', label: 'Tavily (Web Search)' },
  { value: 'serpapi', label: 'SerpAPI' },
  { value: 'replicate', label: 'Replicate (Image Gen)' },
];

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [form, setForm] = useState({ provider: 'openrouter', label: '', apiKey: '' });

  const load = useCallback(async () => {
    const res = await fetch('/api/keys');
    if (res.ok) {
      const data = await res.json();
      setKeys(data.apiKeys || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast.success('Key added');
      setOpen(false);
      setForm({ provider: 'openrouter', label: '', apiKey: '' });
      load();
    } else {
      const e = await res.json();
      toast.error(e.error || 'Failed to add key');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this API key?')) return;
    await fetch(`/api/keys?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Key className="h-6 w-6" /> API Keys
          </h1>
          <p className="text-sm text-muted-foreground">
            Bring your own keys for any provider. Stored AES-256-GCM encrypted. Never sent to the browser.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add API Key</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Provider</Label>
                <Select value={form.provider} onValueChange={(v) => setForm({ ...form, provider: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDERS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Label</Label>
                <Input
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="My OpenRouter key"
                />
              </div>
              <div>
                <Label>API Key</Label>
                <div className="relative">
                  <Input
                    type={showKey ? 'text' : 'password'}
                    value={form.apiKey}
                    onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                    placeholder="sk-or-v1-..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={create} disabled={!form.apiKey || !form.label}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : keys.length === 0 ? (
          <Card className="p-12 text-center">
            <Key className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No API keys yet</h3>
            <p className="text-sm text-muted-foreground">
              Add your first key to start using your own provider. The default TokenRouter key is already configured.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3">
            {keys.map((k) => (
              <Card key={k.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded bg-primary/10 text-primary">
                      <Key className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{k.label}</h3>
                        {k.is_default && (
                          <Badge variant="secondary" className="gap-1">
                            <Star className="h-3 w-3" /> Default
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {k.provider} · {k.key_hint} · Added {formatDistanceToNow(new Date(k.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => remove(k.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
