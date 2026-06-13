/**
 * RAG (Retrieval-Augmented Generation) pipeline.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { createServerSupabase } from './supabase/server';
import { embedMany, embed } from './ai/provider';
import { chunkText, extractText } from './file-parsers';

export async function ingestDocument(opts: {
  userId: string;
  kbId: string;
  title: string;
  source: 'upload' | 'url' | 'youtube' | 'github' | 'note' | 'web';
  sourceUrl?: string;
  file?: File;
  text?: string;
  mimeType?: string;
  sizeBytes?: number;
}) {
  const supabase = await createServerSupabase();
  const { data: doc, error: docErr } = await supabase.from('documents').insert({
    kb_id: opts.kbId,
    user_id: opts.userId,
    title: opts.title,
    source: opts.source,
    source_url: opts.sourceUrl ?? null,
    mime_type: opts.mimeType ?? null,
    size_bytes: opts.sizeBytes ?? 0,
    status: 'processing',
  }).select().single();
  if (docErr) throw docErr;

  try {
    const text = opts.text ?? (opts.file ? await extractText(opts.file, opts.title) : '');
    const chunks = chunkText(text);
    if (chunks.length === 0) throw new Error('No text extracted from document');
    const vectors = await embedMany(chunks, 'text-embedding-3-small');
    const rows = chunks.map((content, i) => ({
      document_id: doc.id,
      kb_id: opts.kbId,
      user_id: opts.userId,
      content,
      embedding: vectors[i] as any,
      position: i,
      tokens: chunks[i]?.length ?? 0,
    }));
    // Batch insert in groups of 100
    for (let i = 0; i < rows.length; i += 100) {
      const { error } = await supabase.from('chunks').insert(rows.slice(i, i + 100));
      if (error) throw error;
    }
    await supabase.from('documents').update({ status: 'ready', total_chunks: chunks.length }).eq('id', doc.id);
    await supabase.rpc('touch_kb_counts', { p_kb: opts.kbId }).then(() => {}).catch(() => {});
    return { id: doc.id, chunks: chunks.length };
  } catch (e) {
    await supabase.from('documents').update({ status: 'failed', error: (e as Error).message }).eq('id', doc.id);
    throw e;
  }
}

export async function retrieveContext(opts: { userId: string; kbId?: string; query: string; topK?: number }) {
  const supabase = await createServerSupabase();
  const embedding = await embed(opts.query, 'text-embedding-3-small');
  let q = supabase.rpc('match_chunks', { p_kb_id: opts.kbId ?? null, p_query_embedding: embedding as any, p_match_count: opts.topK ?? 8, p_threshold: 0.65 } as any);
  const { data, error } = await q;
  if (error) return [];
  return (data ?? []) as Array<{ id: string; document_id: string; content: string; similarity: number }>;
}
