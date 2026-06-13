import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  conversationId: z.string().uuid().optional(),
  format: z.enum(['markdown', 'json', 'html', 'txt']).default('markdown'),
  includeAttachments: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`export:${user.id}`, 10, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const supabase = createServerSupabase();
    if (!parsed.conversationId) {
      return NextResponse.json({ error: 'conversationId required' }, { status: 400 });
    }

    const { data: conv } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', parsed.conversationId)
      .eq('user_id', user.id)
      .single();
    if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const { data: messages } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', parsed.conversationId)
      .order('created_at', { ascending: true });

    if (!messages) return NextResponse.json({ error: 'No messages' }, { status: 404 });

    let output = '';
    let contentType = 'text/plain';
    const title = conv.title || 'conversation';

    if (parsed.format === 'json') {
      output = JSON.stringify({ title, conversation: conv, messages }, null, 2);
      contentType = 'application/json';
    } else if (parsed.format === 'html') {
      output = renderHtml(title, messages);
      contentType = 'text/html';
    } else if (parsed.format === 'txt') {
      output = messages
        .map((m: any) => `[${m.role.toUpperCase()}]\n${m.content}\n`)
        .join('\n---\n\n');
      contentType = 'text/plain';
    } else {
      output = renderMarkdown(title, conv, messages);
      contentType = 'text/markdown';
    }

    return new NextResponse(output, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${slug(title)}.${parsed.format}"`,
      },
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

function renderMarkdown(title: string, conv: any, messages: any[]): string {
  const date = new Date(conv.created_at).toISOString();
  let md = `# ${title}\n\n*Exported from AI Workspace OS — ${date}*\n\n---\n\n`;
  for (const m of messages) {
    md += `## ${m.role === 'user' ? '👤 You' : '🤖 Assistant'}\n\n${m.content}\n\n---\n\n`;
  }
  return md;
}

function renderHtml(title: string, messages: any[]): string {
  const msgs = messages
    .map(
      (m) => `
    <div class="msg msg-${m.role}">
      <div class="role">${m.role === 'user' ? 'You' : 'Assistant'}</div>
      <div class="content">${m.content.replace(/</g, '<')}</div>
    </div>`
    )
    .join('');
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1a1a1a}
h1{border-bottom:2px solid #eee;padding-bottom:12px}
.msg{margin:24px 0;padding:16px;border-radius:8px;border:1px solid #e5e5e5}
.msg-user{background:#f5f5f5}
.msg-assistant{background:#fafbff;border-color:#dde6ff}
.role{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:#666;margin-bottom:8px}
.content{white-space:pre-wrap}
</style></head>
<body><h1>${title}</h1>${msgs}<footer style="margin-top:40px;padding-top:20px;border-top:1px solid #eee;color:#888;font-size:12px">Exported from AI Workspace OS</footer></body></html>`;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'conversation';
}
