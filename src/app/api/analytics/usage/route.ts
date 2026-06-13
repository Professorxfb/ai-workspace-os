import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabase, createServiceClient } from '@/lib/supabase/server';
import { requireUser } from '@/lib/auth';

const schema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  groupBy: z.enum(['day', 'model', 'provider']).default('day'),
});

export async function GET(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(req.url);
    const parsed = schema.parse({
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      groupBy: searchParams.get('groupBy') || 'day',
    });

    const from = parsed.from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const to = parsed.to || new Date().toISOString();

    const supabase = createServerSupabase();
    const { data: usage, error } = await supabase
      .from('usage_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('created_at', from)
      .lte('created_at', to);
    if (error) throw error;

    const totalTokens = (usage || []).reduce(
      (sum, u: any) => sum + (u.input_tokens || 0) + (u.output_tokens || 0),
      0
    );
    const totalCost = (usage || []).reduce((sum, u: any) => sum + (u.cost_estimate || 0), 0);

    const byDay: Record<string, { tokens: number; cost: number; requests: number }> = {};
    const byModel: Record<string, { tokens: number; cost: number; requests: number }> = {};
    const byProvider: Record<string, { tokens: number; cost: number; requests: number }> = {};

    for (const u of usage || []) {
      const day = new Date(u.created_at).toISOString().split('T')[0];
      const tokens = (u.input_tokens || 0) + (u.output_tokens || 0);
      byDay[day] = byDay[day] || { tokens: 0, cost: 0, requests: 0 };
      byDay[day].tokens += tokens;
      byDay[day].cost += u.cost_estimate || 0;
      byDay[day].requests += 1;

      byModel[u.model] = byModel[u.model] || { tokens: 0, cost: 0, requests: 0 };
      byModel[u.model].tokens += tokens;
      byModel[u.model].cost += u.cost_estimate || 0;
      byModel[u.model].requests += 1;

      const provider = u.model?.includes('/') ? u.model.split('/')[0] : 'default';
      byProvider[provider] = byProvider[provider] || { tokens: 0, cost: 0, requests: 0 };
      byProvider[provider].tokens += tokens;
      byProvider[provider].cost += u.cost_estimate || 0;
      byProvider[provider].requests += 1;
    }

    return NextResponse.json({
      summary: {
        totalRequests: (usage || []).length,
        totalTokens,
        totalCost,
        from,
        to,
      },
      byDay: Object.entries(byDay).map(([date, v]) => ({ date, ...v })),
      byModel: Object.entries(byModel).map(([model, v]) => ({ model, ...v })),
      byProvider: Object.entries(byProvider).map(([provider, v]) => ({ provider, ...v })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      { status: 401 }
    );
  }
}
