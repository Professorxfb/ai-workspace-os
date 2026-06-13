import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamChat } from '@/lib/ai/provider';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  prompt: z.string().min(5).max(2000),
  model: z.string().optional(),
  size: z.enum(['1024x1024', '1024x1792', '1792x1024']).default('1024x1024'),
  n: z.number().int().min(1).max(4).default(1),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`image:${user.id}`, 10, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const enhancedPrompt = await enhancePrompt(parsed.prompt, parsed.model);
    const apiKey = process.env.TOKENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    const baseUrl = process.env.TOKENROUTER_BASE_URL || 'https://api.tokenrouter.com/v1';

    if (!apiKey) {
      return NextResponse.json({ error: 'No image generation API key configured' }, { status: 500 });
    }

    const res = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: enhancedPrompt,
        n: parsed.n,
        size: parsed.size,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: `Image API error: ${err}` }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json({ images: data.data || [], prompt: enhancedPrompt });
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

async function enhancePrompt(prompt: string, model?: string): Promise<string> {
  try {
    let full = '';
    for await (const chunk of streamChat({
      model: model || 'MiniMax-M3',
      messages: [
        {
          role: 'system',
          content: 'You are an expert prompt engineer for image generation. Rewrite the user prompt to be vivid, detailed, and optimized for DALL-E 3. Output only the improved prompt, no explanations.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      maxTokens: 500,
    })) {
      if (chunk.type === 'content' && chunk.delta) full += chunk.delta;
    }
    return full.trim() || prompt;
  } catch {
    return prompt;
  }
}
