import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';

const NewConv = z.object({ title: z.string().optional(), model: z.string().optional(), personaId: z.string().uuid().optional(), folderId: z.string().uuid().optional() });

export async function GET() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await supabase
    .from('conversations')
    .select('id, title, model, provider, is_pinned, is_favorite, is_archived, is_temporary, last_message_at, total_messages, total_tokens, folder_id, updated_at')
    .eq('user_id', user.id)
    .order('is_pinned', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ conversations: data });
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = NewConv.parse(await req.json().catch(() => ({})));
  const { data, error } = await supabase.from('conversations').insert({
    user_id: user.id,
    title: body.title ?? 'New chat',
    model: body.model ?? 'MiniMax-M3',
    provider: 'tokenrouter',
    persona_id: body.personaId ?? null,
    folder_id: body.folderId ?? null,
  }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ conversation: data });
}
