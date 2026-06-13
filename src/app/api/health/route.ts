import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'ai-workspace-os', time: new Date().toISOString() });
}
