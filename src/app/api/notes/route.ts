import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, createServiceClient } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().min(1).max(50000),
  type: z.enum(['note', 'document', 'snippet', 'list', 'journal']).default('note'),
  tags: z.array(z.string()).max(20).default([]),
  folderId: z.string().uuid().optional(),
  isPinned: z.boolean().default(false),
  isFavorite: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');
    const search = searchParams.get('q');

    const supabase = createServerSupabase();
    let query = supabase
      .from('notes')
      .select('*')
      .eq('user_id', user.id)
      .order('is_pinned', { ascending: false })
      .order('updated_at', { ascending: false });

    if (type) query = query.eq('type', type);
    if (search) query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`);

    const { data, error } = await query.limit(200);
    if (error) throw error;
    return NextResponse.json({ notes: data });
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
    const rl = await rateLimit(`note:${user.id}`, 60, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('notes')
      .insert({
        user_id: user.id,
        title: parsed.title,
        content: parsed.content,
        type: parsed.type,
        tags: parsed.tags,
        folder_id: parsed.folderId,
        is_pinned: parsed.isPinned,
        is_favorite: parsed.isFavorite,
        word_count: parsed.content.split(/\s+/).length,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ note: data });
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

    if (typeof updates.content === 'string') {
      updates.word_count = updates.content.split(/\s+/).length;
    }

    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from('notes')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ note: data });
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
      .from('notes')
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
