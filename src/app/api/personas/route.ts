import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, createServiceClient } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const createSchema = z.object({
  name: z.string().min(1).max(100),
  avatar: z.string().url().optional(),
  description: z.string().max(500).optional(),
  systemPrompt: z.string().min(10).max(8000),
  tone: z.string().max(50).optional(),
  expertise: z.array(z.string()).max(20).default([]),
  isPublic: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('q');

    const supabase = createServerSupabase();
    let query = supabase
      .from('personas')
      .select('*')
      .or(`user_id.eq.${user.id},is_public.eq.true,is_builtin.eq.true`)
      .order('is_builtin', { ascending: false })
      .order('use_count', { ascending: false })
      .order('created_at', { ascending: false });

    if (search) query = query.ilike('name', `%${search}%`);

    const { data, error } = await query.limit(200);
    if (error) throw error;
    return NextResponse.json({ personas: data });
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
    const rl = await rateLimit(`persona:${user.id}`, 20, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = createSchema.parse(body);

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('personas')
      .insert({
        user_id: user.id,
        name: parsed.name,
        avatar: parsed.avatar,
        description: parsed.description,
        system_prompt: parsed.systemPrompt,
        tone: parsed.tone,
        expertise: parsed.expertise,
        is_public: parsed.isPublic,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ persona: data });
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

export async function PATCH(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const body = await req.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from('personas')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ persona: data });
  } catch (err) {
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
      .from('personas')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
      .eq('is_builtin', false);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
