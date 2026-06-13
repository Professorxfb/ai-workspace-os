/**
 * Web search + deep research (Perplexity-style).
 * Falls back to a simple scraper if no API key is set.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

export interface SearchResult { title: string; url: string; snippet: string; }

export async function webSearch(query: string, maxResults = 8): Promise<SearchResult[]> {
  const tavily = process.env.TAVILY_API_KEY;
  const serp = process.env.SERP_API_KEY;
  if (tavily) {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: tavily, query, max_results: maxResults, include_answer: false }),
    });
    const j: any = await res.json();
    return (j.results ?? []).map((r: any) => ({ title: r.title, url: r.url, snippet: r.content }));
  }
  if (serp) {
    const res = await fetch(`https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${serp}&num=${maxResults}`);
    const j: any = await res.json();
    return (j.organic_results ?? []).map((r: any) => ({ title: r.title, url: r.link, snippet: r.snippet ?? '' }));
  }
  // Minimal fallback: DuckDuckGo lite
  try {
    const res = await fetch(`https://duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 AIWorkspaceOS/1.0' },
    });
    const html = await res.text();
    const results: SearchResult[] = [];
    const re = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    let i = 0;
    while ((m = re.exec(html)) !== null && i < maxResults) {
      results.push({ url: m[1], title: m[2].replace(/<[^>]+>/g, '').trim(), snippet: m[3].replace(/<[^>]+>/g, '').trim() });
      i++;
    }
    return results;
  } catch {
    return [];
  }
}

export async function fetchPageText(url: string, maxChars = 6000): Promise<string> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return text.slice(0, maxChars);
  } catch (e) {
    return `[Failed to fetch: ${(e as Error).message}]`;
  }
}

export async function deepResearch(query: string, onStep?: (s: string) => void) {
  const log = (s: string) => onStep?.(s);
  log(`🔍 Searching the web for: ${query}`);
  const results = await webSearch(query, 10);
  log(`📄 Found ${results.length} sources`);
  const sources: SearchResult[] = [];
  for (const r of results.slice(0, 6)) {
    log(`📥 Reading: ${r.title}`);
    const text = await fetchPageText(r.url, 4000);
    sources.push({ ...r, snippet: text.slice(0, 800) });
  }
  return { query, sources, results };
}
