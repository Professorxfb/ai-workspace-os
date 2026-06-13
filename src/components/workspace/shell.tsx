'use client';
import * as React from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

interface ShellProps {
  user: { id: string; email?: string | null };
  profile?: { full_name?: string | null; avatar_url?: string | null; username?: string | null } | null;
  children: React.ReactNode;
}

/**
 * Authenticated workspace shell — sidebar + topbar + content.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */
export function Shell({ user, profile, children }: ShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar user={user} profile={profile} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
