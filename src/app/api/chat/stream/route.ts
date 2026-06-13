/**
 * Streaming chat API.
 * Server-Sent Events (SSE) for real-time token streaming.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamChat, type ChatMessage, embed } from '@/lib/ai/provider';
import { createServerSupabase } from '@/lib/supabase/server';
import { getUserApiKey } from '@/lib/api-keys';
import { retrieveContext } from '@/lib/rag';
import { deepResearch } from '@/lib/web-search';
import { detectTask, routeModel } from '@/lib/ai/router';
import { rateLimit } from '@/lib/rate-limit';
import { log } from '@/lib/logging';

const Body = z.object({
  conversationId: z.string().uuid().optional(),
  model: z.string().optional(),
  userPreferredModel: z.string().optional(),
  task: z.string().optional(),
  messages: z.array(z.object({
    role: z.enum(['system', 'user', 'assistant', 'tool']),
    content: z.string(),
    name: z.string().optional(),
  })),
  webSearch: z.boolean().optional(),
  useRAG: z.boolean().optional(),
  useMemory: z.boolean().optional(),
  personaPrompt: z.string().optional(),
  attachments: z.array(z.object({
    name: z.string(),
    mime: z.string(),
    text: z.string().optional(),
    url: z.string().optional(),
  })).optional(),
});

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rl = await rateLimit(`chat:${user.id}`, 80, 60_000);
    if (!rl.success) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });

    const body = Body.parse(await req.json());
    const lastUser = [...body.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    const hasImages = (body.attachments ?? []).some((a) => a.mime.startsWith('image/'));

    // Model selection (smart route unless overridden)
    const routed = routeModel({
      task: (body.task as any) ?? detectTask(lastUser, hasImages),
      hasImages,
      userPreferredModel: body.userPreferredModel ?? body.model,
    });
    const modelId = routed.id;

    // Get the user's API key for the chosen provider (if any)
    const provider = routed.provider;
    const overrideKey = await getUserApiKey(provider);

    // Build messages
    const messages: ChatMessage[] = [];
    if (body.personaPrompt) messages.push({ role: 'system', content: body.personaPrompt });

    // Memory injection
    if (body.useMemory !== false) {
      const { data: mems } = await supabase.from('memories').select('key, value').eq('user_id', user.id).eq('is_active', true).order('importance', { ascending: false }).limit(20);
      if (mems && mems.length) {
        const memText = mems.map((m: any) => `- ${m.key}: ${m.value}`).join('\n');
        messages.push({ role: 'system', content: `Relevant long-term memory about the user (use to personalize responses):\n${memText}` });
      }
    }

    // RAG context
    if (body.useRAG) {
      const ctx = await retrieveContext({ userId: user.id, query: lastUser, topK: 6 });
      if (ctx.length) {
        const ctxText = ctx.map((c, i) => `[#${i + 1} | sim=${c.similarity.toFixed(2)}]\n${c.content}`).join('\n\n---\n\n');
        messages.push({ role: 'system', content: `Use the following context from the user's knowledge base to answer. If not relevant, ignore.\n\n${ctxText}` });
      }
    }

    // Web search
    if (body.webSearch) {
      try {
        const research = await deepResearch(lastUser);
        const srcText = research.sources.map((s, i) => `[#${i + 1}] ${s.title} (${s.url})\n${s.snippet}`).join('\n\n');
        messages.push({ role: 'system', content: `Web research results. Cite sources with [#n] markers.\n\n${srcText}` });
      } catch (e) { log.warn('web search failed', { e: (e as Error).message }); }
    }

    // Attachments as image_url or text context
    for (const m of body.messages) {
      if (m.role === 'user' && body.attachments && body.attachments.length) {
        const parts: any[] = [{ type: 'text', text: m.content }];
        for (const a of body.attachments) {
          if (a.mime.startsWith('image/') && a.url) parts.push({ type: 'image_url', image_url: { url: a.url } });
          else if (a.text) parts.push({ type: 'text', text: `\n\n[Attached: ${a.name}]\n${a.text}` });
        }
        messages.push({ role: 'user', content: parts });
      } else {
        messages.push({ role: m.role, content: m.content });
      }
    }

    // Save user message to DB
    let conversationId = body.conversationId;
    if (!conversationId) {
      const title = lastUser.slice(0, 60) || 'New chat';
      const { data: conv } = await supabase.from('conversations').insert({
        user_id: user.id, title, model: modelId, provider, temperature: 0.7, max_tokens: 4096,
      }).select().single();
      conversationId = conv?.id;
    } else {
      await supabase.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', conversationId);
    }
    if (conversationId) {
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        user_id: user.id,
        role: 'user',
        content: lastUser,
        model: modelId,
        provider,
      });
    }

    // Stream response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          let full = '';
          let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
          let cost = 0;
          for await (const chunk of streamChat({ model: modelId, messages, temperature: 0.7, stream: true }, overrideKey)) {
            if (chunk.type === 'content' && chunk.content) {
              full += chunk.content;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', content: chunk.content })}\n\n`));
            } else if (chunk.type === 'finish' && chunk.usage) {
              usage = chunk.usage;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'usage', usage, model: modelId, provider, conversationId })}\n\n`));
            }
          }
          // Persist assistant message + log usage
          if (conversationId) {
            await supabase.from('messages').insert({
              conversation_id: conversationId,
              user_id: user.id,
              role: 'assistant',
              content: full,
              model: modelId,
              provider,
              tokens_input: usage.promptTokens,
              tokens_output: usage.completionTokens,
              tokens_total: usage.totalTokens,
            });
            await supabase.from('usage_logs').insert({
              user_id: user.id, provider, model: modelId, feature: 'chat',
              tokens_input: usage.promptTokens, tokens_output: usage.completionTokens, tokens_total: usage.totalTokens,
            });
            await supabase.from('conversations').update({
              last_message_at: new Date().toISOString(),
              total_messages: (await supabase.from('messages').select('id', { count: 'exact', head: true }).eq('conversation_id', conversationId)).count ?? 0,
              total_tokens: (await supabase.from('messages').select('tokens_total').eq('conversation_id', conversationId)).data?.reduce((s, m: any) => s + (m.tokens_total ?? 0), 0) ?? 0,
            }).eq('id', conversationId);
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
          controller.close();
        } catch (e) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: (e as Error).message })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
