import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { chat } from '@/lib/ai/provider';
import { getUser } from '@/lib/auth';

const Body = z.object({ message: z.string().min(1).max(2000) });

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { message } = Body.parse(await req.json());
  try {
    const res = await chat({
      model: 'MiniMax-M3',
      messages: [
        { role: 'system', content: 'Generate a concise, 3-6 word title for a chat that starts with the user message. Output only the title, no punctuation or quotes.' },
        { role: 'user', content: message },
      ],
      temperature: 0.3,
      maxTokens: 30,
    });
    return NextResponse.json({ title: res.content.trim().replace(/^["']|["']$/g, '') });
  } catch (e) {
    return NextResponse.json({ title: message.slice(0, 50) });
  }
}
