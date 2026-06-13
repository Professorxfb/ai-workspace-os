'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Sparkles, Plus, MessageSquare, Folder, BookOpen, Bot, FileText, Code, Image as ImageIcon,
  Mic, Brain, Search, Globe, Bookmark, Wrench, BarChart3, KeyRound, Settings, LogOut, ChevronsLeft,
} from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface NavItem { href: string; label: string; icon: React.ElementType; }

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Workspace', items: [
      { href: '/chat', label: 'New chat', icon: Plus },
      { href: '/chat/list', label: 'Chats', icon: MessageSquare },
      { href: '/chat/folders', label: 'Folders', icon: Folder },
    ],
  },
  {
    section: 'AI Tools', items: [
      { href: '/agents', label: 'Agents', icon: Bot },
      { href: '/knowledge', label: 'Knowledge base', icon: BookOpen },
      { href: '/research', label: 'Deep research', icon: Globe },
      { href: '/artifacts', label: 'Artifacts', icon: FileText },
    ],
  },
  {
    section: 'Productivity', items: [
      { href: '/workspace/notes', label: 'Notes', icon: FileText },
      { href: '/workspace/documents', label: 'Documents', icon: FileText },
      { href: '/workspace/prompts', label: 'Prompts', icon: Code },
      { href: '/workspace/memories', label: 'Memory', icon: Brain },
      { href: '/workspace/personas', label: 'Personas', icon: Sparkles },
      { href: '/workspace/bookmarks', label: 'Bookmarks', icon: Bookmark },
    ],
  },
  {
    section: 'Account', items: [
      { href: '/usage', label: 'Usage', icon: BarChart3 },
      { href: '/settings/api-keys', label: 'API keys', icon: KeyRound },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function Sidebar({ user, profile }: { user: { email?: string | null }; profile?: { full_name?: string | null; avatar_url?: string | null } | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createBrowserSupabase();
  const [collapsed, setCollapsed] = React.useState(false);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <aside className={cn('border-r bg-card/40 backdrop-blur flex flex-col h-screen sticky top-0 transition-all', collapsed ? 'w-16' : 'w-64')}>
      <div className="flex items-center justify-between p-3 border-b">
        {!collapsed && (
          <Link href="/chat" className="flex items-center gap-2 font-semibold">
            <span className="h-7 w-7 rounded-md gradient-bg flex items-center justify-center text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            AI Workspace
          </Link>
        )}
        <Button size="icon" variant="ghost" onClick={() => setCollapsed((c) => !c)} aria-label="Toggle sidebar">
          <ChevronsLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {NAV.map((group) => (
          <div key={group.section}>
            {!collapsed && <p className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 mb-1">{group.section}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground',
                        active && 'bg-accent text-accent-foreground font-medium',
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-2 border-t">
        <div className={cn('flex items-center gap-2 p-2 rounded-md', !collapsed && 'bg-muted/50')}>
          <Avatar className="h-8 w-8">
            <AvatarImage src={profile?.avatar_url ?? undefined} />
            <AvatarFallback>{(profile?.full_name ?? user?.email ?? 'U').slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{profile?.full_name ?? 'You'}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </div>
          )}
          {!collapsed && (
            <Button size="icon" variant="ghost" onClick={signOut} aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </aside>
  );
}
