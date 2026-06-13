import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { streamChat } from '@/lib/ai/provider';
import { webSearch, fetchPageText } from '@/lib/web-search';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  query: z.string().min(3).max(2000),
  depth: z.enum(['quick', 'standard', 'deep']).default('standard'),
  model: z.string().optional(),
  maxSources: z.number().int().min(2).max(15).default(8),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`research:${user.id}`, 8, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = schema.parse(body);

    const supabase = createServiceClient();
    const { data: research } = await supabase
      .from('research_reports')
      .insert({
        user_id: user.id,
        query: parsed.query,
        status: 'running',
        model: parsed.model || 'MiniMax-M3',
      })
      .select()
      .single();

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'progress', step: 'searching' })}\n\n`));

          const sources = await webSearch(parsed.query, parsed.maxSources);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: 'sources', sources: sources.map((s) => ({ title: s.title, url: s.url, snippet: s.snippet })) })}\n\n`
            )
          );

          let pagesText = '';
          const pagesToFetch = parsed.depth === 'deep' ? sources.length : Math.min(sources.length, 4);
          for (let i = 0; i < pagesToFetch; i++) {
            try {
              const txt = await fetchPageText(sources[i].url);
              pagesText += `\n\n--- Source ${i + 1}: ${sources[i].title} (${sources[i].url}) ---\n${txt.slice(0, 4000)}`;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: 'progress', step: 'fetched', index: i + 1, total: pagesToFetch })}\n\n`)
              );
            } catch {
              // skip
            }
          }

          const systemPrompt = `You are a deep research analyst. Synthesize the provided sources into a comprehensive, well-structured report with:\n1. Executive summary\n2. Key findings (with citations like [1], [2])\n3. Analysis and synthesis\n4. Implications and outlook\n5. References (numbered list with URL)\n\nBe accurate, balanced, and analytical. Use markdown formatting.`;
          const userMsg = `Research question: ${parsed.query}\n\nSources:\n${pagesText || sources.map((s, i) => `[${i + 1}] ${s.title}: ${s.snippet} (${s.url})`).join('\n')}`;

          let fullText = '';
          for await (const chunk of streamChat({
            model: parsed.model || 'MiniMax-M3',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userMsg },
            ],
            temperature: 0.4,
            maxTokens: parsed.depth === 'deep' ? 6000 : 3000,
          })) {
            if (chunk.type === 'content' && chunk.delta) {
              fullText += chunk.delta;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', delta: chunk.delta })}\n\n`));
            }
          }

          if (research) {
            await supabase
              .from('research_reports')
              .update({
                report: fullText,
                sources: sources,
                status: 'completed',
                completed_at: new Date().toISOString(),
              })
              .eq('id', research.id);
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'finish', id: research?.id })}\n\n`));
          controller.close();
        } catch (e) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: String(e) })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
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

export async function GET() {
  try {
    const { user } = await requireUser();
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from('research_reports')
      .select('id, query, status, model, created_at, completed_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({ reports: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }
}
