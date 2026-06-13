import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { CommandPalette } from '@/components/command-palette';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: { default: 'AI Workspace OS', template: '%s • AI Workspace OS' },
  description:
    'The AI Operating System and Personal AI Workspace for research, coding, writing, learning, and building. Built by Mahbubur Rahman.',
  applicationName: 'AI Workspace OS',
  keywords: [
    'AI workspace', 'AI chat', 'ChatGPT alternative', 'Claude alternative',
    'Gemini alternative', 'AI agents', 'RAG', 'deep research', 'knowledge base',
  ],
  authors: [{ name: 'Mahbubur Rahman', url: 'https://facebook.com/mrlfb' }],
  creator: 'Mahbubur Rahman',
  publisher: 'Mahbubur Rahman',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    title: 'AI Workspace OS',
    description: 'Your personal AI Operating System.',
    siteName: 'AI Workspace OS',
  },
  twitter: { card: 'summary_large_image', title: 'AI Workspace OS', creator: '@mrlfb' },
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/icon-192x192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <CommandPalette />
          <div className="flex-1 flex flex-col">{children}</div>
          <SiteFooter />
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
