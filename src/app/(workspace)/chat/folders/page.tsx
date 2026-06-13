'use client';
import * as React from 'react';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Folder as FolderIcon, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#a855f7'];

export default function FoldersPage() {
  const supabase = createBrowserSupabase();
  const [folders, setFolders] = React.useState<any[]>([]);
  const [name, setName] = React.useState('');
  const [color, setColor] = React.useState(COLORS[0]);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async () => {
    const r = await fetch('/api/folders');
    const j = await r.json();
    setFolders(j.folders ?? []);
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    setLoading(true);
    const r = await fetch('/api/folders', { method: 'POST', body: JSON.stringify({ name, color }), headers: { 'Content-Type': 'application/json' } });
    setLoading(false);
    if (r.ok) { setName(''); toast.success('Folder created'); load(); }
    else toast.error('Failed');
  };

  return (
    <div className="container max-w-4xl py-8">
      <h1 className="text-2xl font-bold mb-6">Folders</h1>

      <Card className="mb-6">
        <CardHeader><CardTitle className="text-base">Create folder</CardTitle></CardHeader>
        <CardContent className="flex items-center gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Folder name" className="flex-1" />
          <div className="flex items-center gap-1">
            {COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)} className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-foreground' : 'border-transparent'}`} style={{ background: c }} aria-label={c} />
            ))}
          </div>
          <Button onClick={create} disabled={loading} className="gradient-bg text-white"><Plus className="h-4 w-4 mr-1" />Create</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {folders.map((f) => (
          <Card key={f.id}>
            <CardContent className="p-4 flex items-center gap-3">
              <FolderIcon className="h-5 w-5" style={{ color: f.color }} />
              <div className="flex-1">
                <p className="font-medium text-sm">{f.name}</p>
                <p className="text-xs text-muted-foreground">Updated {new Date(f.updated_at).toLocaleDateString()}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        {folders.length === 0 && (
          <p className="text-sm text-muted-foreground col-span-full">No folders yet.</p>
        )}
      </div>
    </div>
  );
}
