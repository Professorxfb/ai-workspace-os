import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, createServiceClient } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  description: z.string().max(500).optional(),
  category: z.string().max(50).optional(),
  tags: z.array(z.string()).max(20).default([]),
  variables: z.array(z.string()).max(20).default([]),
  isPublic: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const search = searchParams.get('q');

    const supabase = createServerSupabase();
    let query = supabase
      .from('prompts')
      .select('*')
      .or(`user_id.eq.${user.id},is_public.eq.true`)
      .order('use_count', { ascending: false })
      .order('created_at', { ascending: false });

    if (category) query = query.eq('category', category);
    if (search) query = query.ilike('title', `%${search}%`);

    const { data, error } = await query.limit(200);
    if (error) throw error;
    return NextResponse.json({ prompts: data });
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
    const rl = await rateLimit(`prompt:${user.id}`, 30, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = createSchema.parse(body);

    const variables = (parsed.content.match(/\{\{(\w+)\}\}/g) || []).map((v) =>
      v.replace(/[{}\s]/g, '')
    );

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('prompts')
      .insert({
        user_id: user.id,
        title: parsed.title,
        content: parsed.content,
        description: parsed.description,
        category: parsed.category,
        tags: parsed.tags,
        variables: Array.from(new Set([...variables, ...parsed.variables])),
        is_public: parsed.isPublic,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ prompt: data });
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
      .from('prompts')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ prompt: data });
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
      .from('prompts')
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
