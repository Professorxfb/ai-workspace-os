import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { encryptSecret, keyHint } from '@/lib/ai/crypto';
import { rateLimit } from '@/lib/rate-limit';

const createSchema = z.object({
  provider: z.enum(['openrouter', 'openai', 'anthropic', 'gemini', 'tokenrouter', 'mistral', 'cohere', 'groq', 'tavily', 'serpapi', 'replicate', 'elevenlabs']),
  label: z.string().min(1).max(80),
  apiKey: z.string().min(8).max(500),
  isDefault: z.boolean().default(false),
});

export async function GET() {
  try {
    const { user } = await requireUser();
    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from('api_keys')
      .select('id, provider, label, key_hint, is_default, last_used_at, last_4, created_at, status')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ apiKeys: data });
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
    const rl = await rateLimit(`apikey:${user.id}`, 10, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = createSchema.parse(body);

    const { encrypted, iv, tag } = encryptSecret(parsed.apiKey);
    const hint = keyHint(parsed.apiKey);

    if (parsed.isDefault) {
      const supabase0 = createServiceClient();
      await supabase0
        .from('api_keys')
        .update({ is_default: false })
        .eq('user_id', user.id)
        .eq('provider', parsed.provider);
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('api_keys')
      .insert({
        user_id: user.id,
        provider: parsed.provider,
        label: parsed.label,
        encrypted_key: encrypted,
        iv,
        tag,
        key_hint: hint,
        last_4: hint.replace(/[^0-9a-z]/gi, '').slice(-4) || hint.slice(-4),
        is_default: parsed.isDefault,
        status: 'active',
      })
      .select('id, provider, label, key_hint, is_default, created_at, status')
      .single();

    if (error) throw error;
    return NextResponse.json({ apiKey: data });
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

export async function DELETE(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const supabase = createServiceClient();
    const { error } = await supabase
      .from('api_keys')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
