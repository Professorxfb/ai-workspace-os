/**
 * Resolve user's API key (per provider) with encrypted storage.
 * Server-side only. Falls back to env default.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { createServerSupabase } from './supabase/server';
import { decryptSecret } from './ai/crypto';

export async function getUserApiKey(provider: string): Promise<string | undefined> {
  try {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return undefined;
    const { data } = await supabase
      .from('api_keys')
      .select('encrypted_key, is_default')
      .eq('user_id', user.id)
      .eq('provider', provider)
      .order('is_default', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.encrypted_key) {
      return decryptSecret(data.encrypted_key);
    }
    // update last_used_at (fire and forget)
    void supabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('user_id', user.id).eq('provider', provider);
  } catch (e) {
    // ignore
  }
  return undefined;
}
