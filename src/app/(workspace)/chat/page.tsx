'use client';
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Composer } from '@/components/chat/composer';
import { MessageBubble, type Message } from '@/components/chat/message';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { ArrowDown, Share2, Star, Pin, MoreHorizontal, Trash2, Settings2, Sparkles, Bot, BookOpen, Globe } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  { icon: Sparkles, title: 'Write me a blog post', desc: 'about AI in 2026' },
  { icon: Code, title: 'Code a Next.js server action', desc: 'with zod validation' },
  { icon: Globe, title: 'Research', desc: 'the future of multimodal AI' },
  { icon: BookOpen, title: 'Explain RAG', desc: 'like I\'m five' },
];

export default function ChatPage() {
  const params = useSearchParams();
  const router = useRouter();
  const supabase = createBrowserSupabase();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [model, setModel] = useState('MiniMax-M3');
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const initialQuery = params.get('q');

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, autoScroll]);

  // Detect scroll-up to pause auto-scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      setAutoScroll(atBottom);
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Open existing or auto-send initial query
  useEffect(() => {
    const id = params.get('id');
    if (id) {
      setConversationId(id);
      loadConversation(id);
    } else if (initialQuery) {
      void handleSend({ content: initialQuery, model, attachments: [] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  async function loadConversation(id: string) {
    const r = await fetch(`/api/conversations/${id}`);
    const j = await r.json();
    if (j.messages) setMessages(j.messages.map((m: any) => ({
      id: m.id, role: m.role, content: m.content, model: m.model, createdAt: m.created_at,
    })));
    if (j.conversation) setModel(j.conversation.model);
  }

  async function handleSend({ content, model, attachments, webSearch, useRAG, useMemory }: any) {
    if (!content.trim()) return;
    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content, attachments };
    setMessages((m) => [...m, userMsg]);
    setIsStreaming(true);
    setAutoScroll(true);

    const assistantMsg: Message = { id: crypto.randomUUID(), role: 'assistant', content: '', model, isStreaming: true };
    setMessages((m) => [...m, assistantMsg]);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId, model, userPreferredModel: model,
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
          webSearch, useRAG, useMemory,
          attachments: attachments.map((f: File) => ({ name: f.name, mime: f.type, url: URL.createObjectURL(f) })),
        }),
        signal: ctrl.signal,
      });
      if (!res.body) throw new Error('No response body');
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));
        for (const line of lines) {
          try {
            const ev = JSON.parse(line.slice(6));
            if (ev.type === 'content') {
              acc += ev.content;
              setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, content: acc } : mm)));
            } else if (ev.type === 'usage') {
              if (ev.conversationId) setConversationId(ev.conversationId);
              setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, model: ev.model } : mm)));
            } else if (ev.type === 'error') {
              acc += `\n\n_Error: ${ev.error}_`;
              setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, content: acc } : mm)));
            }
          } catch {}
        }
      }
      setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, isStreaming: false } : mm)));
      // Auto-generate title after first exchange
      if (!conversationId && messages.length <= 1) {
        fetch('/api/chat/title', { method: 'POST', body: JSON.stringify({ message: content }), headers: { 'Content-Type': 'application/json' } })
          .then((r) => r.json())
          .then((j) => { if (j.title) router.replace(`/chat?id=${conversationId ?? ''}&t=${Date.now()}`); });
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, content: mm.content + `\n\n_Error: ${e.message}_`, isStreaming: false } : mm)));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  const stop = () => { abortRef.current?.abort(); setIsStreaming(false); };
  const regenerate = async () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      setMessages((m) => m.slice(0, -1));
      await handleSend({ content: lastUser.content, model, attachments: lastUser.attachments ?? [] });
    }
  };

  const updateConv = async (patch: any) => {
    if (!conversationId) return;
    await fetch(`/api/conversations/${conversationId}`, { method: 'PATCH', body: JSON.stringify(patch), headers: { 'Content-Type': 'application/json' } });
  };

  const deleteConv = async () => {
    if (!conversationId) { setMessages([]); return; }
    if (!confirm('Delete this chat?')) return;
    await fetch(`/api/conversations/${conversationId}`, { method: 'DELETE' });
    setMessages([]); setConversationId(null);
    router.push('/chat');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)]">
      {/* Chat header */}
      <div className="border-b px-4 h-12 flex items-center justify-between">
        <div className="text-sm font-medium truncate">
          {messages[0]?.content?.slice(0, 60) ?? 'New conversation'}
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" onClick={() => updateConv({ is_pinned: true })} title="Pin"><Pin className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" onClick={() => updateConv({ is_favorite: true })} title="Favorite"><Star className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" onClick={() => navigator.clipboard.writeText(window.location.href)} title="Share"><Share2 className="h-4 w-4" /></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => updateConv({ is_archived: true })}>Archive</DropdownMenuItem>
              <DropdownMenuItem onClick={() => updateConv({ is_temporary: true })}>Make temporary</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={deleteConv} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.length === 0 && (
          <div className="container max-w-3xl py-20 text-center">
            <h1 className="text-3xl md:text-4xl font-bold gradient-text mb-3">How can I help you today?</h1>
            <p className="text-muted-foreground mb-10">Ask anything, run an agent, do research, analyze a file, or pick a suggestion.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend({ content: `${s.title} ${s.desc}`, model, attachments: [] })}
                  className="rounded-xl border bg-card p-4 text-left hover:shadow-md transition"
                >
                  <s.icon className="h-4 w-4 mb-2 text-primary" />
                  <p className="font-medium text-sm">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.desc}</p>
                </button>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <Link href="/agents" className="rounded-full border bg-card px-3 py-1 hover:bg-accent">🤖 Agents</Link>
              <Link href="/research" className="rounded-full border bg-card px-3 py-1 hover:bg-accent">🌐 Research</Link>
              <Link href="/knowledge" className="rounded-full border bg-card px-3 py-1 hover:bg-accent">📚 Knowledge</Link>
              <Link href="/artifacts" className="rounded-full border bg-card px-3 py-1 hover:bg-accent">🧩 Artifacts</Link>
            </div>
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onRegenerate={m.role === 'assistant' ? regenerate : undefined} onEdit={(c) => { setMessages((mm) => mm.map((x) => x.id === m.id ? { ...x, content: c } : x)); }} />
        ))}
        {!autoScroll && messages.length > 0 && (
          <Button
            size="icon"
            variant="secondary"
            onClick={() => { setAutoScroll(true); scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }}
            className="fixed bottom-32 right-6 rounded-full shadow-lg"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        )}
      </div>

      <Composer onSend={handleSend as any} onStop={stop} isStreaming={isStreaming} defaultModel={model} onModelChange={setModel} />
    </div>
  );
}
