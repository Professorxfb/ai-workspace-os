import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { streamChat } from '@/lib/ai/provider';
import { rateLimit } from '@/lib/rate-limit';

const runSchema = z.object({
  agentSlug: z.string().min(1),
  input: z.string().min(1).max(20_000),
  conversationId: z.string().uuid().optional(),
  model: z.string().optional(),
  context: z.record(z.string(), z.any()).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from('agents')
      .select('id, slug, name, description, category, icon, tags, is_builtin, use_count, created_at')
      .order('is_builtin', { ascending: false })
      .order('use_count', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ agents: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`agent:${user.id}`, 20, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = runSchema.parse(body);

    const supabase = createServiceClient();
    const { data: agent, error } = await supabase
      .from('agents')
      .select('*')
      .eq('slug', parsed.agentSlug)
      .single();
    if (error || !agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    const systemPrompt = `${agent.system_prompt}\n\nOutput format: ${agent.output_format}.\n${agent.guardrails ? `Guardrails: ${agent.guardrails}` : ''}`;

    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: parsed.input },
    ];

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let fullText = '';
        try {
          for await (const chunk of streamChat({
            model: parsed.model || agent.default_model || 'MiniMax-M3',
            messages,
            temperature: agent.temperature ?? 0.7,
            maxTokens: agent.max_tokens ?? 2048,
          })) {
            if (chunk.type === 'content' && chunk.delta) {
              fullText += chunk.delta;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', delta: chunk.delta })}\n\n`));
            } else if (chunk.type === 'usage' && chunk.usage) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'usage', usage: chunk.usage })}\n\n`));
            } else if (chunk.type === 'error') {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: chunk.error })}\n\n`));
            } else if (chunk.type === 'finish') {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'finish' })}\n\n`));
            }
          }

          await supabase.from('agent_runs').insert({
            user_id: user.id,
            agent_id: agent.id,
            input: parsed.input,
            output: fullText,
            model: parsed.model || agent.default_model,
            status: 'completed',
          });

          await supabase.rpc('increment_agent_use_count', { agent_id_param: agent.id });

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
