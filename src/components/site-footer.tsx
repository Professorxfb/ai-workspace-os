import Link from 'next/link';
import { Github, Facebook, Sparkles } from 'lucide-react';

/**
 * Site footer with Mahbubur Rahman credit and Facebook contact link.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */
export function SiteFooter() {
  return (
    <footer className="border-t bg-card/30 backdrop-blur supports-[backdrop-filter]:bg-card/30">
      <div className="container py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg mb-2">
              <span className="h-7 w-7 rounded-md gradient-bg flex items-center justify-center text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              AI Workspace OS
            </Link>
            <p className="text-sm text-muted-foreground max-w-md">
              The AI Operating System and Personal AI Workspace. Chat, research, code,
              write, and build with every leading model in one beautiful place.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/chat" className="hover:text-foreground">Chat</Link></li>
              <li><Link href="/agents" className="hover:text-foreground">Agents</Link></li>
              <li><Link href="/knowledge" className="hover:text-foreground">Knowledge Base</Link></li>
              <li><Link href="/workspace" className="hover:text-foreground">Workspace</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/settings" className="hover:text-foreground">Settings</Link></li>
              <li><Link href="/settings/api-keys" className="hover:text-foreground">API Keys</Link></li>
              <li><Link href="/usage" className="hover:text-foreground">Usage</Link></li>
              <li><Link href="/login" className="hover:text-foreground">Sign in</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} AI Workspace OS. Built with ♥ by{' '}
            <a
              href="https://facebook.com/mrlfb"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-foreground hover:underline"
            >
              Mahbubur Rahman
            </a>
            .
          </p>
          <div className="flex items-center gap-3">
            <a
              href="https://facebook.com/mrlfb"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Mahbubur Rahman on Facebook"
              className="hover:text-foreground inline-flex items-center gap-1.5"
            >
              <Facebook className="h-4 w-4" />
              <span>facebook.com/mrlfb</span>
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="hover:text-foreground"
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
