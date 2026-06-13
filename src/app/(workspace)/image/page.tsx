'use client';

import { useState } from 'react';
import { ImageIcon, Sparkles, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function ImageStudioPage() {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('1024x1024');
  const [images, setImages] = useState<string[]>([]);
  const [running, setRunning] = useState(false);

  const generate = async () => {
    if (!prompt.trim()) return;
    setRunning(true);
    setImages([]);
    try {
      const res = await fetch('/api/image/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, size }),
      });
      if (!res.ok) {
        const e = await res.json();
        toast.error(e.error || 'Failed');
        setRunning(false);
        return;
      }
      const data = await res.json();
      setImages((data.images || []).map((img: any) => img.url || img.b64_json).filter(Boolean));
    } catch (e) {
      toast.error(String(e));
    }
    setRunning(false);
  };

  const download = async (url: string) => {
    const res = await fetch(url);
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ai-image-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <ImageIcon className="h-6 w-6" /> Image Studio
        </h1>
        <p className="text-sm text-muted-foreground">Generate images with DALL-E 3 via your AI provider.</p>
      </div>

      <div className="space-y-3 border-b p-6">
        <Textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A futuristic city skyline at sunset, cyberpunk style, neon lights, ultra detailed"
        />
        <div className="flex items-end gap-3">
          <div className="w-48">
            <Label>Size</Label>
            <Select value={size} onValueChange={setSize}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1024x1024">1024×1024 (square)</SelectItem>
                <SelectItem value="1024x1792">1024×1792 (portrait)</SelectItem>
                <SelectItem value="1792x1024">1792×1024 (landscape)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={generate} disabled={running || !prompt.trim()} size="lg">
            <Sparkles className="mr-2 h-4 w-4" />
            {running ? 'Generating...' : 'Generate'}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {images.length === 0 ? (
          <Card className="flex h-64 items-center justify-center text-muted-foreground">
            {running ? 'Painting your image...' : 'Your images will appear here.'}
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {images.map((url, i) => (
              <Card key={i} className="overflow-hidden">
                <img src={url} alt={`Generated ${i + 1}`} className="w-full" />
                <div className="p-2">
                  <Button size="sm" variant="outline" className="w-full" onClick={() => download(url)}>
                    <Download className="mr-2 h-3 w-3" /> Download
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
