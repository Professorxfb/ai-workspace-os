/**
 * Smart Model Router
 * Automatically selects the best model for a given task.
 * Allows manual override.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { MODELS, DEFAULT_MODEL, getModel, type ModelDefinition } from './models';

export type TaskType =
  | 'coding'
  | 'research'
  | 'reasoning'
  | 'vision'
  | 'writing'
  | 'summarization'
  | 'translation'
  | 'creative'
  | 'analysis'
  | 'conversation'
  | 'agents'
  | 'math'
  | 'planning'
  | 'general';

export interface RouterHints {
  task?: TaskType;
  inputLength?: number;
  hasImages?: boolean;
  preferSpeed?: boolean;
  preferCost?: boolean;
  userPreferredModel?: string;
  allowedProviders?: string[];
  fallbackModel?: string;
}

const TASK_TO_PREFERRED: Record<TaskType, string[]> = {
  coding: ['MiniMax-M3', 'MiniMax-Coder', 'anthropic/claude-3.5-sonnet', 'openai/gpt-4o', 'deepseek/deepseek-chat'],
  research: ['anthropic/claude-3.5-sonnet', 'MiniMax-M3-Pro', 'openai/gpt-4o', 'gemini-1.5-pro', 'MiniMax-M3'],
  reasoning: ['openai/o1-preview', 'openai/o1-mini', 'MiniMax-M3-Pro', 'anthropic/claude-3.5-sonnet', 'MiniMax-M3'],
  vision: ['gemini-1.5-pro', 'MiniMax-Vision', 'MiniMax-M3', 'openai/gpt-4o', 'anthropic/claude-3.5-sonnet'],
  writing: ['anthropic/claude-3.5-sonnet', 'MiniMax-M3', 'openai/gpt-4o', 'qwen/qwen-2.5-72b-instruct'],
  summarization: ['MiniMax-M3', 'openai/gpt-4o-mini', 'google/gemini-2.0-flash-exp', 'MiniMax-M3-Pro'],
  translation: ['MiniMax-M3', 'openai/gpt-4o', 'gemini-1.5-pro', 'anthropic/claude-3.5-sonnet'],
  creative: ['anthropic/claude-3.5-sonnet', 'MiniMax-M3', 'openai/gpt-4o'],
  analysis: ['anthropic/claude-3.5-sonnet', 'MiniMax-M3-Pro', 'openai/gpt-4o', 'MiniMax-M3'],
  conversation: ['MiniMax-M3', 'openai/gpt-4o-mini', 'google/gemini-2.0-flash-exp'],
  agents: ['MiniMax-M3', 'MiniMax-M3-Pro', 'anthropic/claude-3.5-sonnet'],
  math: ['openai/o1-preview', 'openai/o1-mini', 'MiniMax-M3-Pro', 'MiniMax-M3'],
  planning: ['anthropic/claude-3.5-sonnet', 'MiniMax-M3-Pro', 'MiniMax-M3'],
  general: ['MiniMax-M3', 'openai/gpt-4o-mini', 'google/gemini-2.0-flash-exp', 'MiniMax-M3-Pro'],
};

export function detectTask(prompt: string, hasImages = false): TaskType {
  if (hasImages) return 'vision';
  const p = prompt.toLowerCase().trim();
  if (/\b(code|function|class|api|bug|refactor|implement|typescript|python|javascript|sql|html|css|react|next|node)\b/.test(p)) return 'coding';
  if (/\b(research|study|investigate|analyze|compare|deep dive|comprehensive)\b/.test(p)) return 'research';
  if (/\b(reason|prove|logic|step[- ]by[- ]step|think through)\b/.test(p)) return 'reasoning';
  if (/\b(write|article|blog|story|essay|script|copy|headline|caption)\b/.test(p)) return 'writing';
  if (/\b(summarize|summary|tl;dr|brief|recap)\b/.test(p)) return 'summarization';
  if (/\b(translate|in spanish|in french|in german|in chinese|in japanese)\b/.test(p)) return 'translation';
  if (/\b(plan|strategy|roadmap|architect|design system)\b/.test(p)) return 'planning';
  if (/\b(calculate|solve|equation|derivative|integral|math)\b/.test(p)) return 'math';
  if (/\b(agent|task|workflow|automate|run)\b/.test(p)) return 'agents';
  if (p.length < 80) return 'conversation';
  return 'general';
}

export function routeModel(hints: RouterHints = {}): ModelDefinition {
  // Manual override always wins
  if (hints.userPreferredModel) {
    const m = getModel(hints.userPreferredModel);
    if (m) return m;
  }
  const task = hints.task ?? 'general';
  const candidates = TASK_TO_PREFERRED[task] ?? TASK_TO_PREFERRED.general;
  for (const id of candidates) {
    const m = getModel(id);
    if (!m) continue;
    if (hints.hasImages && !m.capabilities.includes('vision')) continue;
    if (hints.allowedProviders && !hints.allowedProviders.includes(m.provider)) continue;
    if (hints.preferSpeed && m.contextWindow > 200000) continue;
    if (hints.preferCost && (m.inputCostPer1k ?? 0) > 0.001) continue;
    return m;
  }
  return getModel(DEFAULT_MODEL)!;
}

export function listAvailableModels(): ModelDefinition[] {
  return MODELS;
}
