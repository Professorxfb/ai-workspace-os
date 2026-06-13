'use client';
import * as React from 'react';
import { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, Paperclip, Image as ImageIcon, Mic, StopCircle, Sparkles, Wand2, X, FileText, Brain, Globe } from 'lucide-react';
import { ModelPicker } from './model-picker';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';

interface Props {
  onSend: (payload: { content: string; model: string; attachments: File[]; webSearch?: boolean; useRAG?: boolean; useMemory?: boolean }) => void;
  onStop?: () => void;
  isStreaming?: boolean;
  defaultModel?: string;
  onModelChange?: (m: string) => void;
}

export function Composer({ onSend, onStop, isStreaming, defaultModel = 'MiniMax-M3', onModelChange }: Props) {
  const [content, setContent] = useState('');
  const [model, setModel] = useState(defaultModel);
  const [files, setFiles] = useState<File[]>([]);
  const [webSearch, setWebSearch] = useState(false);
  const [useRAG, setUseRAG] = useState(false);
  const [useMemory, setUseMemory] = useState(true);
  const [recording, setRecording] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => { onModelChange?.(model); }, [model, onModelChange]);
  useEffect(() => {
    if (taRef.current) {
      taRef.current.style.height = 'auto';
      taRef.current.style.height = Math.min(taRef.current.scrollHeight, 220) + 'px';
    }
  }, [content]);

  // paste images
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of Array.from(items)) {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) setFiles((p) => [...p, f]);
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  // drag/drop
  const [dragOver, setDragOver] = useState(false);
  useEffect(() => {
    const onDragOver = (e: DragEvent) => { e.preventDefault(); setDragOver(true); };
    const onDragLeave = () => setDragOver(false);
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (dropped.length) setFiles((p) => [...p, ...dropped]);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  const send = () => {
    if (!content.trim() || isStreaming) return;
    onSend({ content: content.trim(), model, attachments: files, webSearch, useRAG, useMemory });
    setContent('');
    setFiles([]);
  };

  // Speech-to-text
  const startRecording = () => {
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) { alert('Speech recognition not supported in this browser.'); return; }
    const r = new SR();
    r.continuous = false; r.interimResults = true; r.lang = 'en-US';
    r.onresult = (e: any) => {
      let txt = '';
      for (let i = e.resultIndex; i < e.results.length; i++) txt += e.results[i][0].transcript;
      setContent((c) => (c ? c + ' ' : '') + txt);
    };
    r.onend = () => setRecording(false);
    r.start();
    setRecording(true);
  };

  return (
    <div className="border-t bg-background/80 backdrop-blur p-3">
      <div className="max-w-3xl mx-auto">
        {dragOver && (
          <div className="mb-2 rounded-md border-2 border-dashed border-primary p-4 text-center text-sm">
            Drop files to attach
          </div>
        )}

        {files.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {files.map((f, i) => (
              <Badge key={i} variant="secondary" className="flex items-center gap-1">
                {f.type.startsWith('image/') ? <ImageIcon className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                <span className="truncate max-w-[140px]">{f.name}</span>
                <button onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button>
              </Badge>
            ))}
          </div>
        )}

        <div className="rounded-2xl border bg-card shadow-sm focus-within:ring-1 focus-within:ring-ring">
          <Textarea
            ref={taRef as any}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
            }}
            placeholder="Ask anything… (Enter to send · Shift+Enter for new line · ⌘K for commands)"
            className="min-h-[60px] max-h-[220px] resize-none border-0 focus-visible:ring-0 shadow-none"
            rows={1}
          />
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-1 flex-wrap">
              <input ref={fileRef} type="file" hidden multiple accept="image/*,.pdf,.docx,.txt,.md" onChange={(e) => setFiles([...files, ...Array.from(e.target.files ?? [])])} />
              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant="ghost" onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
              </TooltipTrigger><TooltipContent>Attach files</TooltipContent></Tooltip>

              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant={recording ? 'destructive' : 'ghost'} onClick={startRecording}>
                  {recording ? <StopCircle className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
              </TooltipTrigger><TooltipContent>Voice input</TooltipContent></Tooltip>

              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant={webSearch ? 'secondary' : 'ghost'} onClick={() => setWebSearch(!webSearch)}>
                  <Globe className="h-4 w-4" />
                </Button>
              </TooltipTrigger><TooltipContent>Web search</TooltipContent></Tooltip>

              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant={useRAG ? 'secondary' : 'ghost'} onClick={() => { setUseRAG(!useRAG); if (!useRAG) router.push('/knowledge'); }}>
                  <FileText className="h-4 w-4" />
                </Button>
              </TooltipTrigger><TooltipContent>Knowledge base (RAG)</TooltipContent></Tooltip>

              <Tooltip><TooltipTrigger asChild>
                <Button size="icon" variant={useMemory ? 'secondary' : 'ghost'} onClick={() => setUseMemory(!useMemory)}>
                  <Brain className="h-4 w-4" />
                </Button>
              </TooltipTrigger><TooltipContent>Use memory</TooltipContent></Tooltip>

              <Popover>
                <PopoverTrigger asChild>
                  <Button size="sm" variant="ghost"><Wand2 className="h-4 w-4 mr-1" />Enhance</Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 text-sm">
                  <p className="font-medium mb-1">Prompt enhancement</p>
                  <p className="text-muted-foreground text-xs mb-2">Rewrite your prompt to be clearer and more effective.</p>
                  <Button size="sm" className="w-full" onClick={async () => {
                    try {
                      const r = await fetch('/api/chat/enhance', { method: 'POST', body: JSON.stringify({ prompt: content }), headers: { 'Content-Type': 'application/json' } });
                      const j = await r.json();
                      if (j.enhanced) setContent(j.enhanced);
                    } catch {}
                  }}>Enhance prompt</Button>
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex items-center gap-2">
              <ModelPicker value={model} onChange={setModel} />
              {isStreaming ? (
                <Button size="icon" variant="destructive" onClick={onStop}><StopCircle className="h-4 w-4" /></Button>
              ) : (
                <Button size="icon" onClick={send} disabled={!content.trim()} className="gradient-bg text-white">
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] text-muted-foreground mt-2">
          AI can make mistakes. Verify important information. <span className="opacity-50">·</span> Built by <a href="https://facebook.com/mrlfb" className="hover:underline" target="_blank" rel="noopener noreferrer">Mahbubur Rahman</a>
        </p>
      </div>
    </div>
  );
}
