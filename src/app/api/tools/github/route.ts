import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamChat } from '@/lib/ai/provider';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  repo: z.string().min(3).max(200),
  action: z.enum(['overview', 'structure', 'readme', 'issues', 'code-review', 'tech-stack']).default('overview'),
  model: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`gh:${user.id}`, 20, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const repoMatch = parsed.repo.match(/github\.com\/([^/]+\/[^/]+)/);
    const repoPath = repoMatch ? repoMatch[1].replace(/\.git$/, '') : parsed.repo.replace(/\.git$/, '');
    if (!/^[^/]+\/[^/]+$/.test(repoPath)) {
      return NextResponse.json({ error: 'Invalid GitHub repo format' }, { status: 400 });
    }

    const headers: Record<string, string> = {
      'User-Agent': 'AI-Workspace-OS',
      Accept: 'application/vnd.github+json',
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const repoRes = await fetch(`https://api.github.com/repos/${repoPath}`, { headers });
    if (!repoRes.ok) {
      return NextResponse.json({ error: `GitHub repo not found: ${repoPath}` }, { status: 404 });
    }
    const repo = await repoRes.json();

    const readmeRes = await fetch(`https://api.github.com/repos/${repoPath}/readme`, { headers });
    let readmeText = '';
    if (readmeRes.ok) {
      const readme = await readmeRes.json();
      const content = Buffer.from(readme.content, 'base64').toString('utf-8').slice(0, 20_000);
      readmeText = content;
    }

    const treeRes = await fetch(`https://api.github.com/repos/${repoPath}/git/trees/${repo.default_branch}?recursive=1`, { headers });
    let tree = '';
    if (treeRes.ok) {
      const t = await treeRes.json();
      tree = (t.tree || [])
        .filter((n: any) => n.type === 'blob' && !n.path.includes('node_modules') && !n.path.includes('.git/'))
        .slice(0, 200)
        .map((n: any) => n.path)
        .join('\n');
    }

    const prompts: Record<string, string> = {
      overview: `Provide a comprehensive overview of the GitHub repository: ${repoPath}\n\nRepository: ${JSON.stringify(repo, null, 2)}\n\nREADME:\n${readmeText}`,
      structure: `Analyze the project structure and architecture. List the main directories, what they contain, and how the code is organized:\n\n${tree}\n\nREADME excerpt:\n${readmeText.slice(0, 5000)}`,
      readme: `Improve and rewrite the README for this project. Make it professional, well-structured with sections for: title, description, features, installation, usage, configuration, contributing, license:\n\nRepository: ${repo.full_name}\n\nCurrent README:\n${readmeText}`,
      issues: `Suggest 5-10 well-written GitHub issues that would be valuable contributions to this project. Each issue should have: clear title, problem description, acceptance criteria, and effort estimate:\n\nProject: ${repoPath}\n\nStructure:\n${tree}\n\nREADME:\n${readmeText.slice(0, 5000)}`,
      'code-review': `Review the code structure of this project and provide insights on: code organization, patterns used, potential improvements, and notable design decisions:\n\n${tree}\n\nREADME:\n${readmeText}`,
      'tech-stack': `Identify the technology stack used in this project. List all languages, frameworks, libraries, build tools, and dev tools you can detect. Explain the role of each:\n\n${tree}\n\nREADME:\n${readmeText}`,
    };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamChat({
            model: parsed.model || 'MiniMax-M3',
            messages: [
              { role: 'system', content: 'You are an expert software engineer analyzing GitHub repositories. Be precise, technical, and thorough.' },
              { role: 'user', content: prompts[parsed.action] },
            ],
            temperature: 0.3,
            maxTokens: 3000,
          })) {
            if (chunk.type === 'content' && chunk.delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', delta: chunk.delta })}\n\n`));
            } else if (chunk.type === 'finish') {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'finish' })}\n\n`));
            }
          }
          controller.close();
        } catch (e) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: String(e) })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', issues: err.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
