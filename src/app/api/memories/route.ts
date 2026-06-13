import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, createServiceClient } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const createSchema = z.object({
  content: z.string().min(1).max(4000),
  category: z.enum(['preference', 'fact', 'instruction', 'context', 'skill']).default('context'),
  importance: z.number().int().min(1).max(10).default(5),
  source: z.enum(['manual', 'auto', 'conversation']).default('manual'),
  tags: z.array(z.string()).max(20).default([]),
  expiresAt: z.string().datetime().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('q');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);

    const supabase = createServerSupabase();
    let query = supabase
      .from('memories')
      .select('*')
      .eq('user_id', user.id)
      .order('importance', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    if (category) query = query.eq('category', category);
    if (search) query = query.ilike('content', `%${search}%`);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ memories: data });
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
    const rl = await rateLimit(`memory:${user.id}`, 30, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = createSchema.parse(body);

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('memories')
      .insert({
        user_id: user.id,
        content: parsed.content,
        category: parsed.category,
        importance: parsed.importance,
        source: parsed.source,
        tags: parsed.tags,
        expires_at: parsed.expiresAt,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ memory: data });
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

    const supabase = createServerSupabase();
    const { error } = await supabase
      .from('memories')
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
