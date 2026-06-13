import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';
import { uploadToBucket } from '@/lib/storage';
import { extractText } from '@/lib/file-parsers';
import { z } from 'zod';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  filename: z.string(),
  mimeType: z.string(),
  kind: z.string().optional(),
  conversationId: z.string().uuid().optional(),
  messageId: z.string().uuid().optional(),
  extract: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const form = await req.formData();
    const file = form.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const meta = Body.parse({
      filename: form.get('filename') ?? file.name,
      mimeType: form.get('mimeType') ?? file.type,
      kind: form.get('kind') ?? undefined,
      conversationId: form.get('conversationId') ?? undefined,
      messageId: form.get('messageId') ?? undefined,
      extract: form.get('extract') === 'true',
    });

    const path = `${user.id}/${Date.now()}-${file.name}`;
    const { publicUrl, path: storagePath } = await uploadToBucket('attachments', path, file, file.type);

    let text: string | null = null;
    if (meta.extract) text = await extractText(file, file.name);

    const { data, error } = await supabase.from('attachments').insert({
      user_id: user.id,
      message_id: meta.messageId ?? null,
      conversation_id: meta.conversationId ?? null,
      filename: meta.filename,
      mime_type: meta.mimeType,
      size_bytes: file.size,
      storage_path: storagePath,
      public_url: publicUrl,
      kind: (meta.kind ?? 'other') as any,
      extracted_text: text,
    }).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    return NextResponse.json({ attachment: data });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
