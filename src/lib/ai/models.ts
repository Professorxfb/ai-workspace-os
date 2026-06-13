/**
 * AI Models Registry
 * Centralized definition of all supported AI models across providers.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

export type Provider = 'tokenrouter' | 'openrouter' | 'gemini' | 'anthropic' | 'openai';

export type ModelCapability = 'chat' | 'vision' | 'code' | 'reasoning' | 'tools' | 'streaming' | 'json' | 'long-context';

export interface ModelDefinition {
  id: string;
  name: string;
  provider: Provider;
  description?: string;
  contextWindow: number;
  maxOutput?: number;
  inputCostPer1k?: number; // USD
  outputCostPer1k?: number; // USD
  capabilities: ModelCapability[];
  isFavorite?: boolean;
  isNew?: boolean;
  tier?: 'free' | 'pro' | 'enterprise';
}

export const MODELS: ModelDefinition[] = [
  // ===== TokenRouter =====
  {
    id: 'MiniMax-M3',
    name: 'MiniMax M3',
    provider: 'tokenrouter',
    description: 'Default flagship model — fast, smart, multimodal.',
    contextWindow: 200000,
    maxOutput: 16000,
    inputCostPer1k: 0.0002,
    outputCostPer1k: 0.0006,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'json', 'long-context'],
    isFavorite: true,
    isNew: true,
    tier: 'free',
  },
  {
    id: 'MiniMax-M3-Pro',
    name: 'MiniMax M3 Pro',
    provider: 'tokenrouter',
    description: 'Advanced reasoning, long-context, multimodal.',
    contextWindow: 1000000,
    inputCostPer1k: 0.001,
    outputCostPer1k: 0.003,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'json', 'long-context'],
    tier: 'pro',
  },
  {
    id: 'MiniMax-Coder',
    name: 'MiniMax Coder',
    provider: 'tokenrouter',
    description: 'Specialized for code generation and review.',
    contextWindow: 200000,
    capabilities: ['chat', 'code', 'tools', 'streaming'],
    tier: 'free',
  },
  {
    id: 'MiniMax-Vision',
    name: 'MiniMax Vision',
    provider: 'tokenrouter',
    description: 'Optimized multimodal vision model.',
    contextWindow: 128000,
    capabilities: ['chat', 'vision', 'streaming'],
    tier: 'free',
  },

  // ===== OpenRouter =====
  {
    id: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'openrouter',
    description: 'Top-tier reasoning, code, and writing.',
    contextWindow: 200000,
    inputCostPer1k: 0.003,
    outputCostPer1k: 0.015,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'json', 'long-context'],
    isFavorite: true,
    tier: 'pro',
  },
  {
    id: 'anthropic/claude-3-opus',
    name: 'Claude 3 Opus',
    provider: 'openrouter',
    description: 'Most powerful Claude model for complex tasks.',
    contextWindow: 200000,
    inputCostPer1k: 0.015,
    outputCostPer1k: 0.075,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'json', 'long-context'],
    tier: 'pro',
  },
  {
    id: 'openai/gpt-4o',
    name: 'GPT-4o',
    provider: 'openrouter',
    description: 'OpenAI flagship multimodal.',
    contextWindow: 128000,
    inputCostPer1k: 0.005,
    outputCostPer1k: 0.015,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'json'],
    isFavorite: true,
    tier: 'pro',
  },
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openrouter',
    description: 'Fast, affordable multimodal.',
    contextWindow: 128000,
    inputCostPer1k: 0.00015,
    outputCostPer1k: 0.0006,
    capabilities: ['chat', 'vision', 'tools', 'streaming', 'json'],
    tier: 'free',
  },
  {
    id: 'openai/o1-preview',
    name: 'o1 Preview',
    provider: 'openrouter',
    description: 'Advanced reasoning model.',
    contextWindow: 128000,
    capabilities: ['chat', 'reasoning', 'streaming'],
    tier: 'enterprise',
  },
  {
    id: 'openai/o1-mini',
    name: 'o1 Mini',
    provider: 'openrouter',
    description: 'Faster reasoning model.',
    contextWindow: 128000,
    capabilities: ['chat', 'reasoning', 'streaming'],
    tier: 'pro',
  },
  {
    id: 'google/gemini-2.0-flash-exp',
    name: 'Gemini 2.0 Flash',
    provider: 'openrouter',
    description: 'Fast multimodal model with vision.',
    contextWindow: 1000000,
    capabilities: ['chat', 'vision', 'code', 'tools', 'streaming', 'long-context'],
    tier: 'free',
  },
  {
    id: 'deepseek/deepseek-chat',
    name: 'DeepSeek V3',
    provider: 'openrouter',
    description: 'Strong open-source chat model.',
    contextWindow: 64000,
    capabilities: ['chat', 'code', 'tools', 'streaming'],
    tier: 'free',
  },
  {
    id: 'deepseek/deepseek-r1',
    name: 'DeepSeek R1',
    provider: 'openrouter',
    description: 'Open-source reasoning model.',
    contextWindow: 64000,
    capabilities: ['chat', 'reasoning', 'streaming'],
    isNew: true,
    tier: 'free',
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct',
    name: 'Qwen 2.5 72B',
    provider: 'openrouter',
    description: 'Strong multilingual model.',
    contextWindow: 128000,
    capabilities: ['chat', 'code', 'tools', 'streaming'],
    tier: 'free',
  },

  // ===== Direct Gemini =====
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'gemini',
    description: 'Long-context multimodal via Google.',
    contextWindow: 2000000,
    capabilities: ['chat', 'vision', 'code', 'reasoning', 'tools', 'streaming', 'long-context'],
    tier: 'pro',
  },
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    provider: 'gemini',
    description: 'Fast long-context model.',
    contextWindow: 1000000,
    capabilities: ['chat', 'vision', 'tools', 'streaming', 'long-context'],
    tier: 'free',
  },
];

export const DEFAULT_MODEL = 'MiniMax-M3';

export function getModel(id: string): ModelDefinition | undefined {
  return MODELS.find((m) => m.id === id);
}

export function getProviderForModel(id: string): Provider {
  return getModel(id)?.provider ?? 'tokenrouter';
}
