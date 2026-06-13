import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';

const schema = z.object({
  bookmark: z.boolean(),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    const supabase = createServerSupabase();
    let query = supabase
      .from('bookmarks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (type) query = query.eq('target_type', type);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ bookmarks: data });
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
    const body = await req.json();
    const parsed = schema.parse(body);
    const { targetType, targetId, title, url, metadata } = body;

    const supabase = createServerSupabase();
    if (parsed.bookmark) {
      const { data, error } = await supabase
        .from('bookmarks')
        .upsert(
          { user_id: user.id, target_type: targetType, target_id: targetId, title, url, metadata },
          { onConflict: 'user_id,target_type,target_id' }
        )
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ bookmark: data });
    } else {
      const { error } = await supabase
        .from('bookmarks')
        .delete()
        .eq('user_id', user.id)
        .eq('target_type', targetType)
        .eq('target_id', targetId);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
