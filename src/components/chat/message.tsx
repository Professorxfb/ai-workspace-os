'use client';
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Markdown } from './markdown';
import { ArtifactCard, extractArtifacts } from './artifact';
import { Copy, Check, RefreshCw, Edit3, Volume2, User, Bot, Sparkles, ThumbsUp, ThumbsDown } from 'lucide-react';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  model?: string | null;
  createdAt?: string;
  attachments?: Array<{ url: string; mime: string; name: string }>;
  isStreaming?: boolean;
}

interface Props {
  message: Message;
  onRegenerate?: () => void;
  onEdit?: (content: string) => void;
  onSpeak?: (text: string) => void;
}

export function MessageBubble({ message, onRegenerate, onEdit, onSpeak }: Props) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const artifacts = !isUser && !message.isStreaming ? extractArtifacts(message.content) : [];
  // Remove artifact code fences from displayed markdown body
  const bodyText = artifacts.length
    ? message.content.replace(/```(html|react|jsx|tsx|mermaid|svg)\b[^\n]*\n[\s\S]*?```/gi, '').trim()
    : message.content;

  const copy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`group flex gap-3 px-4 py-5 ${isUser ? 'bg-muted/30' : ''}`}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className={isUser ? 'bg-blue-500/10 text-blue-500' : 'gradient-bg text-white'}>
          {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{isUser ? 'You' : 'AI'}</span>
          {message.model && <span>· {message.model}</span>}
          {message.isStreaming && <span className="typing-dots"><span/><span/><span/></span>}
        </div>

        {editing ? (
          <div className="space-y-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full min-h-[100px] rounded-md border bg-background p-2 text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { onEdit?.(draft); setEditing(false); }}>Save & submit</Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <>
            {message.attachments && message.attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {message.attachments.map((a, i) => (
                  a.mime.startsWith('image/') ? (
                    <img key={i} src={a.url} alt={a.name} className="max-h-48 rounded-md border" />
                  ) : (
                    <a key={i} href={a.url} target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-2 text-xs hover:bg-accent">{a.name}</a>
                  )
                ))}
              </div>
            )}
            <Markdown>{bodyText}</Markdown>

            {artifacts.map((a, i) => <ArtifactCard key={i} artifact={a} />)}
          </>
        )}

        {!editing && (
          <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button size="icon" variant="ghost" onClick={copy} title="Copy">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </Button>
            {onRegenerate && !isUser && (
              <Button size="icon" variant="ghost" onClick={onRegenerate} title="Regenerate">
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            )}
            {onEdit && isUser && (
              <Button size="icon" variant="ghost" onClick={() => setEditing(true)} title="Edit">
                <Edit3 className="h-3.5 w-3.5" />
              </Button>
            )}
            {onSpeak && !isUser && (
              <Button size="icon" variant="ghost" onClick={() => onSpeak(message.content)} title="Speak">
                <Volume2 className="h-3.5 w-3.5" />
              </Button>
            )}
            {!isUser && (
              <>
                <Button size="icon" variant="ghost" title="Good response"><ThumbsUp className="h-3.5 w-3.5" /></Button>
                <Button size="icon" variant="ghost" title="Bad response"><ThumbsDown className="h-3.5 w-3.5" /></Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
