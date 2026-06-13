import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchPageText } from '@/lib/web-search';
import { streamChat } from '@/lib/ai/provider';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  url: z.string().url(),
  action: z.enum(['summarize', 'extract', 'rewrite', 'transcript']).default('summarize'),
  model: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`url:${user.id}`, 20, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const text = await fetchPageText(parsed.url);
    const truncated = text.slice(0, 30_000);

    let prompt = '';
    switch (parsed.action) {
      case 'summarize':
        prompt = `Summarize this page clearly. Include main points, key takeaways, and important details:\n\nURL: ${parsed.url}\n\n${truncated}`;
        break;
      case 'extract':
        prompt = `Extract the most important facts, quotes, data points, and conclusions from this page. Format as bullet points:\n\nURL: ${parsed.url}\n\n${truncated}`;
        break;
      case 'rewrite':
        prompt = `Rewrite this page content in your own words while preserving meaning. Make it engaging and clear:\n\nURL: ${parsed.url}\n\n${truncated}`;
        break;
      case 'transcript':
        prompt = `Clean up and format this content as a readable transcript/article:\n\nURL: ${parsed.url}\n\n${truncated}`;
        break;
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamChat({
            model: parsed.model || 'MiniMax-M3',
            messages: [
              { role: 'system', content: 'You are a precise web content analyst. Be accurate, structured, and concise.' },
              { role: 'user', content: prompt },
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
