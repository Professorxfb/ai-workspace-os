'use client';
import * as React from 'react';
import { MODELS, type ModelDefinition } from '@/lib/ai/models';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Zap, Star, Cpu } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ModelPicker({ value, onChange, compact = false }: { value: string; onChange: (v: string) => void; compact?: boolean }) {
  const grouped = React.useMemo(() => {
    const map = new Map<string, ModelDefinition[]>();
    for (const m of MODELS) {
      const arr = map.get(m.provider) ?? [];
      arr.push(m);
      map.set(m.provider, arr);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('w-auto min-w-[180px]', compact && 'h-8 text-xs')}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[400px]">
        {grouped.map(([provider, models]) => (
          <SelectGroup key={provider}>
            <SelectLabel className="capitalize">{provider}</SelectLabel>
            {models.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                <div className="flex items-center gap-2">
                  {m.id === 'MiniMax-M3' || m.id === 'MiniMax-M3-Pro' ? <Sparkles className="h-3.5 w-3.5 text-violet-500" /> : m.capabilities.includes('vision') ? <Cpu className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                  <span>{m.name}</span>
                  {m.isFavorite && <Star className="h-3 w-3 text-amber-500 fill-amber-500" />}
                </div>
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
