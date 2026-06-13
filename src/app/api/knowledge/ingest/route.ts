import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { ingestDocument } from '@/lib/rag';

const Body = z.object({ kbId: z.string().uuid(), attachmentId: z.string().uuid() });

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { kbId, attachmentId } = Body.parse(await req.json());
  const { data: att } = await supabase.from('attachments').select('*').eq('id', attachmentId).eq('user_id', user.id).single();
  if (!att) return NextResponse.json({ error: 'Attachment not found' }, { status: 404 });
  const result = await ingestDocument({
    userId: user.id,
    kbId,
    title: att.filename,
    source: 'upload',
    text: att.extracted_text ?? undefined,
    mimeType: att.mime_type,
    sizeBytes: att.size_bytes,
  });
  return NextResponse.json(result);
}
