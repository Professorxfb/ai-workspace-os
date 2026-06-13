import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`whisper:${user.id}`, 30, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const form = await req.formData();
    const file = form.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const apiKey = process.env.TOKENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    const baseUrl = process.env.TOKENROUTER_BASE_URL || 'https://api.tokenrouter.com/v1';
    if (!apiKey) {
      return NextResponse.json({ error: 'Whisper not configured' }, { status: 500 });
    }

    const fd = new FormData();
    fd.append('file', file);
    fd.append('model', 'whisper-1');

    const res = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: fd,
    });

    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json({ error: err }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json({ text: data.text });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
