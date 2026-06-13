/**
 * Upload helpers for Supabase Storage.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { createServerSupabase } from './supabase/server';

export async function uploadToBucket(bucket: string, path: string, body: File | Blob | ArrayBuffer, contentType?: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.storage.from(bucket).upload(path, body, { contentType, upsert: true });
  if (error) throw error;
  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return { path: data.path, publicUrl: pub.publicUrl };
}
