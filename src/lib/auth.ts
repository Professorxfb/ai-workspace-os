/**
 * Server-side auth helpers
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { createServerSupabase } from './supabase/server';

export async function getUser() {
  const supabase = await createServerSupabase();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
}

export async function requireUser() {
  const u = await getUser();
  if (!u) throw new Error('Unauthorized');
  return u;
}

export async function getProfile() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return data;
}
