import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, Brain, Code, FileText, Image, Mic, Search, Sparkles, Wrench, Zap, Bot, BookOpen, Network, ShieldCheck } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background" />
        <div className="container relative z-10 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground mb-6">
            <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            Your AI Operating System — built by Mahbubur Rahman
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            One workspace. <br />
            <span className="gradient-text">Every AI you need.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
            Chat with the best models, run agents, build knowledge bases, do deep research,
            analyze files, generate images, and ship faster — all in one beautiful workspace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="gradient-bg text-white hover:opacity-90">
              <Link href="/signup">Get started free <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>

          <div className="mt-12 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
            {['MiniMax-M3', 'Claude 3.5', 'GPT-4o', 'Gemini 1.5', 'DeepSeek', 'Qwen'].map((m) => (
              <span key={m} className="rounded-full border bg-card px-3 py-1">{m}</span>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="container py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-6 hover:shadow-lg transition-all">
              <div className="h-10 w-10 rounded-lg gradient-bg flex items-center justify-center mb-4 text-white">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="rounded-2xl border bg-card p-12 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to upgrade your AI workflow?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Join thousands of researchers, developers, and creators using AI Workspace OS every day.
          </p>
          <Button asChild size="lg" className="gradient-bg text-white">
            <Link href="/signup">Start free <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

const FEATURES = [
  { icon: Brain, title: 'Multi-Model Chat', desc: 'Switch between Claude, GPT, Gemini, DeepSeek, and more — or let our smart router pick the best one.' },
  { icon: Wrench, title: 'AI Agents', desc: 'Pre-built agents for research, coding, SEO, content, YouTube, marketing, and more.' },
  { icon: BookOpen, title: 'Knowledge Base (RAG)', desc: 'Upload PDFs, docs, and notes. Chat with your files using vector search.' },
  { icon: Search, title: 'Deep Research', desc: 'Perplexity-style web search with citations and structured reports.' },
  { icon: FileText, title: 'Artifacts', desc: 'Render HTML, React, Markdown, and Mermaid diagrams live alongside chat.' },
  { icon: Code, title: 'Coding Workspace', desc: 'Pair-program with AI that understands your repo, runs code, and reviews diffs.' },
  { icon: Image, title: 'Vision & Images', desc: 'Paste screenshots, drag images, OCR, UI review, image generation and editing.' },
  { icon: Mic, title: 'Voice', desc: 'Speech-to-text and text-to-speech for hands-free AI conversations.' },
  { icon: Network, title: 'Memory', desc: 'Long-term memory for preferences, style, and saved facts — always in context.' },
  { icon: Bot, title: 'Personas', desc: 'Pre-tuned experts for development, research, teaching, SEO, writing, and more.' },
  { icon: Zap, title: 'Command Palette', desc: 'Press ⌘K to do anything: search, research, summarize, translate, code, image, agent.' },
  { icon: ShieldCheck, title: 'Secure by Default', desc: 'Encrypted secrets, RBAC, rate limiting, audit logs, and PWA support.' },
];
