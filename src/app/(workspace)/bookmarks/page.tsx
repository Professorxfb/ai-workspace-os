'use client';

import { useEffect, useState } from 'react';
import { Bookmark, ExternalLink, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { toast } from 'sonner';

type Bookmark = {
  id: string;
  target_type: string;
  target_id: string;
  title: string;
  url?: string;
  metadata: any;
  created_at: string;
};

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetch('/api/bookmarks');
    if (res.ok) {
      const data = await res.json();
      setBookmarks(data.bookmarks || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (b: Bookmark) => {
    const res = await fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookmark: false,
        targetType: b.target_type,
        targetId: b.target_id,
      }),
    });
    if (res.ok) {
      toast.success('Removed');
      load();
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Bookmark className="h-6 w-6" /> Bookmarks
        </h1>
        <p className="text-sm text-muted-foreground">All your saved messages, conversations, and notes in one place.</p>
      </div>

      <ScrollArea className="flex-1 p-6">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : bookmarks.length === 0 ? (
          <Card className="p-12 text-center">
            <Bookmark className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No bookmarks yet</h3>
            <p className="text-sm text-muted-foreground">Bookmark messages and conversations to find them quickly.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {bookmarks.map((b) => (
              <Card key={b.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{b.title}</h3>
                      <Badge variant="outline">{b.target_type}</Badge>
                    </div>
                    {b.url && (
                      <a href={b.url} className="mt-1 flex items-center gap-1 text-xs text-primary">
                        <ExternalLink className="h-3 w-3" /> Open
                      </a>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">{new Date(b.created_at).toLocaleString()}</p>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => remove(b)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
