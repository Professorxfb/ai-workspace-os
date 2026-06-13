import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { streamChat } from '@/lib/ai/provider';

const schema = z.object({
  text: z.string().min(1).max(5000),
  voice: z.enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']).default('alloy'),
  model: z.string().default('tts-1'),
});

export async function POST(req: NextRequest) {
  try {
    await requireUser();
    const body = await req.json();
    const parsed = schema.parse(body);

    const apiKey = process.env.TOKENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    const baseUrl = process.env.TOKENROUTER_BASE_URL || 'https://api.tokenrouter.com/v1';
    if (!apiKey) {
      return NextResponse.json({ error: 'TTS not configured' }, { status: 500 });
    }

    const res = await fetch(`${baseUrl}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: parsed.model, input: parsed.text, voice: parsed.voice }),
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: err }, { status: 502 });
    }

    return new Response(res.body, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Disposition': `attachment; filename="speech.mp3"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
