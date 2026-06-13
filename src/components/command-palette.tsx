'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { Search, MessageSquare, BookOpen, Bot, FileText, Code, Image as ImageIcon, Mic, Sparkles, Globe, BarChart3, Settings, KeyRound, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

/**
 * Global command palette (⌘K / Ctrl+K).
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const run = (cmd: string) => {
    setOpen(false);
    const [name, ...args] = cmd.split(' ');
    switch (name) {
      case '/new': router.push('/chat?new=1'); break;
      case '/search':
      case '/research': router.push('/research'); break;
      case '/summarize': router.push(`/chat?preset=summarize&q=${encodeURIComponent(args.join(' '))}`); break;
      case '/translate': router.push(`/chat?preset=translate&q=${encodeURIComponent(args.join(' '))}`); break;
      case '/code': router.push('/agents/coding-agent'); break;
      case '/image': router.push(`/chat?preset=image&q=${encodeURIComponent(args.join(' '))}`); break;
      case '/agent': router.push('/agents'); break;
      default: router.push(`/chat?q=${encodeURIComponent(cmd)}`); break;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <Command label="Command palette" className="bg-popover" shouldFilter>
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Type a command or search… (/new /research /code /image …)"
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="ml-auto text-[10px] text-muted-foreground border rounded px-1.5 py-0.5">ESC</kbd>
          </div>
          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">No results found.</Command.Empty>

            <Command.Group heading="Commands" className="text-xs text-muted-foreground px-2 py-1.5">
              <Item icon={Plus} label="New chat" shortcut="/new" onSelect={() => run('/new')} />
              <Item icon={Globe} label="Deep research" shortcut="/research" onSelect={() => run('/research')} />
              <Item icon={FileText} label="Summarize" shortcut="/summarize" onSelect={() => run('/summarize')} />
              <Item icon={Sparkles} label="Translate" shortcut="/translate" onSelect={() => run('/translate')} />
              <Item icon={Code} label="Code with AI" shortcut="/code" onSelect={() => run('/code')} />
              <Item icon={ImageIcon} label="Generate image" shortcut="/image" onSelect={() => run('/image')} />
              <Item icon={Bot} label="Run an agent" shortcut="/agent" onSelect={() => run('/agent')} />
            </Command.Group>

            <Command.Group heading="Navigate" className="text-xs text-muted-foreground px-2 py-1.5">
              <Item icon={MessageSquare} label="Chats" onSelect={() => router.push('/chat')} />
              <Item icon={BookOpen} label="Knowledge base" onSelect={() => router.push('/knowledge')} />
              <Item icon={Bot} label="Agents" onSelect={() => router.push('/agents')} />
              <Item icon={FileText} label="Documents" onSelect={() => router.push('/workspace/documents')} />
              <Item icon={Code} label="Notes" onSelect={() => router.push('/workspace/notes')} />
              <Item icon={BarChart3} label="Usage" onSelect={() => router.push('/usage')} />
              <Item icon={KeyRound} label="API keys" onSelect={() => router.push('/settings/api-keys')} />
              <Item icon={Settings} label="Settings" onSelect={() => router.push('/settings')} />
            </Command.Group>

            <Command.Group heading="Ask AI" className="text-xs text-muted-foreground px-2 py-1.5">
              {query && (
                <Item icon={Sparkles} label={`Ask: ${query}`} onSelect={() => run(query)} />
              )}
            </Command.Group>
          </Command.List>

          <div className="border-t p-2 text-[10px] text-muted-foreground flex justify-between">
            <span>Tip: type <code className="bg-muted rounded px-1">/</code> for commands</span>
            <span>Press <kbd className="border rounded px-1">⌘K</kbd> to toggle</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function Item({ icon: Icon, label, shortcut, onSelect }: { icon: React.ElementType; label: string; shortcut?: string; onSelect: () => void }) {
  return (
    <Command.Item onSelect={onSelect} className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer aria-selected:bg-accent">
      <Icon className="h-4 w-4" />
      <span className="text-sm flex-1">{label}</span>
      {shortcut && <kbd className="text-[10px] border rounded px-1.5 py-0.5 text-muted-foreground">{shortcut}</kbd>}
    </Command.Item>
  );
}
