import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase } from '@/lib/supabase/server';
import { ingestDocument } from '@/lib/rag';
import { fetchPageText } from '@/lib/web-search';

const Body = z.object({ kbId: z.string().uuid(), url: z.string().url(), source: z.enum(['web','youtube','github']) });

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { kbId, url, source } = Body.parse(await req.json());
  const text = await fetchPageText(url, 30_000);
  const title = new URL(url).hostname + ' · ' + (new URL(url).pathname.split('/').filter(Boolean).slice(-1)[0] ?? '');
  const result = await ingestDocument({ userId: user.id, kbId, title, source, sourceUrl: url, text });
  return NextResponse.json(result);
}
