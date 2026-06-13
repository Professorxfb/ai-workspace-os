import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { streamChat } from '@/lib/ai/provider';
import { requireUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

const schema = z.object({
  url: z.string().url(),
  action: z.enum(['summary', 'transcript', 'chapters', 'keypoints', 'blog', 'thread']).default('summary'),
  model: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireUser();
    const rl = await rateLimit(`yt:${user.id}`, 20, 60_000);
    if (!rl.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
    const body = await req.json();
    const parsed = schema.parse(body);

    const videoId = extractVideoId(parsed.url);
    if (!videoId) {
      return NextResponse.json({ error: 'Invalid YouTube URL' }, { status: 400 });
    }

    let transcript = '';
    try {
      const r = await fetch(
        `https://www.youtube.com/watch?v=${videoId}`,
        { headers: { 'User-Agent': 'Mozilla/5.0' } }
      );
      const html = await r.text();
      const m = html.match(/"captions":\s*(\{.*?\}),"videoDetails"/s);
      const captions = m?.[1] ? JSON.parse(m[1]) : null;
      const tracks: any[] = captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const baseUrl = tracks[0]?.baseUrl;
      if (baseUrl) {
        const tr = await fetch(baseUrl);
        const xml = await tr.text();
        transcript = xml
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
      }
    } catch {
      transcript = '';
    }

    if (!transcript) {
      return NextResponse.json({
        error: 'No transcript available for this video. The video may not have captions enabled.',
      }, { status: 422 });
    }

    const truncated = transcript.slice(0, 30_000);
    const prompts: Record<string, string> = {
      summary: `Summarize this YouTube video transcript. Include main topic, key points, and conclusion. Be concise:\n\n${truncated}`,
      transcript: `Clean up and format this YouTube transcript as a readable article. Remove filler words, fix punctuation, add paragraph breaks:\n\n${truncated}`,
      chapters: `Generate timestamped chapters for this video. Format as:\n## Chapter Title\n0:00 - 0:00\nBrief description\n\nTranscript:\n${truncated}`,
      keypoints: `Extract the top 10 most important points from this video as a numbered list with brief explanations:\n\n${truncated}`,
      blog: `Convert this YouTube video into a well-structured blog post with H2/H3 headings, introduction, body, and conclusion. Maintain the speaker's tone:\n\n${truncated}`,
      thread: `Convert this video into a viral Twitter/X thread (10-15 tweets). Use hooks, line breaks, and a strong final tweet:\n\n${truncated}`,
    };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamChat({
            model: parsed.model || 'MiniMax-M3',
            messages: [
              { role: 'system', content: 'You are an expert at analyzing and repurposing video content. Be accurate and engaging.' },
              { role: 'user', content: prompts[parsed.action] },
            ],
            temperature: 0.5,
            maxTokens: 3500,
          })) {
            if (chunk.type === 'content' && chunk.delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'content', delta: chunk.delta })}\n\n`));
            } else if (chunk.type === 'finish') {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'finish', videoId })}\n\n`));
            }
          }
          controller.close();
        } catch (e) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: String(e) })}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', issues: err.issues }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}
