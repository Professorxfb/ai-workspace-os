import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat } from '@/lib/ai/provider';
import { getUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const Body = z.object({ prompt: z.string().min(1).max(4000) });

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const rl = await rateLimit(`enhance:${user.id}`, 30, 60_000);
  if (!rl.success) return NextResponse.json({ error: 'Rate limit' }, { status: 429 });
  const { prompt } = Body.parse(await req.json());
  try {
    const res = await chat({
      model: 'MiniMax-M3',
      messages: [
        { role: 'system', content: 'You rewrite user prompts to be clearer, more specific, and more effective. Output ONLY the improved prompt, no preamble, no explanation.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      maxTokens: 800,
    });
    return NextResponse.json({ enhanced: res.content.trim() });
  } catch (e) {
    return NextResponse.json({ enhanced: prompt, error: (e as Error).message });
  }
}
