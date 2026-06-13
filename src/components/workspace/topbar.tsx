'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, Sparkles, Command as CommandIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function Topbar() {
  const router = useRouter();
  const [q, setQ] = React.useState('');

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
      <div className="flex items-center gap-3 px-4 h-14">
        <div className="md:hidden">
          <span className="h-7 w-7 rounded-md gradient-bg flex items-center justify-center text-white">
            <Sparkles className="h-4 w-4" />
          </span>
        </div>
        <form
          className="flex-1 max-w-xl"
          onSubmit={(e) => { e.preventDefault(); if (q) router.push(`/chat?q=${encodeURIComponent(q)}`); }}
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search anything… (⌘K for commands)"
              className="pl-9 pr-12"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5 text-[10px] text-muted-foreground border rounded px-1.5">
              <CommandIcon className="h-3 w-3" />K
            </kbd>
          </div>
        </form>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="https://facebook.com/mrlfb" target="_blank" rel="noopener noreferrer" className="text-xs">Contact</a>
          </Button>
        </div>
      </div>
    </header>
  );
}
