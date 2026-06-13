'use client';

import { useEffect, useState } from 'react';
import { Code2, ExternalLink, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { createBrowserSupabase } from '@/lib/supabase/server';

type Conversation = { id: string; title: string; updated_at: string; model: string };

export default function ArtifactsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createBrowserSupabase();
      const { data } = await supabase
        .from('conversations')
        .select('id, title, updated_at, model')
        .order('updated_at', { ascending: false })
        .limit(50);
      setConversations(data || []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Code2 className="h-6 w-6" /> Artifacts
        </h1>
        <p className="text-sm text-muted-foreground">
          Code blocks and HTML/React components extracted from your chats. Click any conversation to view.
        </p>
      </div>

      <ScrollArea className="flex-1 p-6">
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : conversations.length === 0 ? (
          <Card className="p-12 text-center">
            <Code2 className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold">No artifacts yet</h3>
            <p className="text-sm text-muted-foreground">
              Ask the AI to generate code, HTML, React components, or Mermaid diagrams and they'll appear here.
            </p>
            <Button asChild className="mt-4">
              <Link href="/chat">Start chatting</Link>
            </Button>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {conversations.map((c) => (
              <Card key={c.id} className="p-4 transition hover:border-primary/50">
                <Link href={`/chat?id=${c.id}`}>
                  <h3 className="line-clamp-1 font-semibold">{c.title || 'Untitled'}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(c.updated_at).toLocaleString()}
                  </p>
                  <div className="mt-2 flex gap-1">
                    <Badge variant="outline">{c.model}</Badge>
                  </div>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
