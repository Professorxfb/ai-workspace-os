/**
 * AI Provider Abstraction Layer
 * Unified interface for all AI providers. Never expose keys to frontend.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import OpenAI from 'openai';
import { getModel, MODELS, type ModelDefinition, type Provider } from './models';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | ChatContentPart[];
  name?: string;
  tool_call_id?: string;
}

export interface ChatContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string; detail?: 'low' | 'high' | 'auto' };
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
  stream?: boolean;
  tools?: Array<{ type: 'function'; function: { name: string; description?: string; parameters?: unknown } }>;
  toolChoice?: 'auto' | 'none' | 'required' | { type: 'function'; function: { name: string } };
  responseFormat?: { type: 'text' | 'json_object' };
  user?: string;
  signal?: AbortSignal;
}

export interface ChatResponse {
  id: string;
  model: string;
  provider: Provider;
  content: string;
  finishReason: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  costUsd: number;
  latencyMs: number;
  toolCalls?: Array<{ id: string; name: string; arguments: string }>;
  raw?: unknown;
}

export interface StreamChunk {
  type: 'content' | 'tool_call' | 'finish' | 'error' | 'usage';
  content?: string;
  toolCall?: { id: string; name: string; arguments: string };
  finishReason?: string;
  usage?: ChatResponse['usage'];
  error?: string;
}

// ===========================================================================
// Provider clients
// ===========================================================================
function getEnv(key: string, fallback = ''): string {
  return process.env[key] ?? fallback;
}

function getOpenAICompatibleClient(provider: Provider, overrideKey?: string): OpenAI {
  const config: Record<Provider, { apiKey: string; baseURL: string }> = {
    tokenrouter: {
      apiKey: overrideKey ?? getEnv('TOKENROUTER_API_KEY'),
      baseURL: getEnv('TOKENROUTER_BASE_URL', 'https://api.tokenrouter.com/v1'),
    },
    openrouter: {
      apiKey: overrideKey ?? getEnv('OPENROUTER_API_KEY'),
      baseURL: getEnv('OPENROUTER_BASE_URL', 'https://openrouter.ai/api/v1'),
    },
    openai: {
      apiKey: overrideKey ?? getEnv('OPENAI_API_KEY'),
      baseURL: getEnv('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
    },
    gemini: {
      apiKey: overrideKey ?? getEnv('GEMINI_API_KEY'),
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    },
    anthropic: {
      apiKey: overrideKey ?? getEnv('ANTHROPIC_API_KEY'),
      baseURL: 'https://api.anthropic.com/v1',
    },
  };
  const { apiKey, baseURL } = config[provider];
  if (!apiKey) {
    throw new Error(`Missing API key for provider: ${provider}`);
  }
  return new OpenAI({ apiKey, baseURL });
}

function estimateCost(model: ModelDefinition, prompt: number, completion: number): number {
  const input = (model.inputCostPer1k ?? 0) * (prompt / 1000);
  const output = (model.outputCostPer1k ?? 0) * (completion / 1000);
  return Number((input + output).toFixed(6));
}

// ===========================================================================
// Non-streaming chat
// ===========================================================================
export async function chat(request: ChatRequest, overrideKey?: string): Promise<ChatResponse> {
  const def = getModel(request.model);
  if (!def) throw new Error(`Unknown model: ${request.model}`);

  const client = getOpenAICompatibleClient(def.provider, overrideKey);
  const start = Date.now();

  const res = await client.chat.completions.create({
    model: request.model,
    messages: request.messages as OpenAI.Chat.ChatCompletionMessageParam[],
    temperature: request.temperature ?? 0.7,
    max_tokens: request.maxTokens ?? 4096,
    top_p: request.topP,
    frequency_penalty: request.frequencyPenalty,
    presence_penalty: request.presencePenalty,
    stop: request.stop,
    tools: request.tools as OpenAI.Chat.ChatCompletionTool[] | undefined,
    tool_choice: request.toolChoice as OpenAI.Chat.ChatCompletionCreateParams['tool_choice'],
    response_format: request.responseFormat as OpenAI.Chat.ChatCompletionCreateParams['response_format'],
    user: request.user,
    stream: false,
  });

  const choice = res.choices?.[0];
  const usage = res.usage ?? { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
  const promptTokens = usage.prompt_tokens ?? 0;
  const completionTokens = usage.completion_tokens ?? 0;

  return {
    id: res.id,
    model: res.model,
    provider: def.provider,
    content: choice?.message?.content ?? '',
    finishReason: choice?.finish_reason ?? 'stop',
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: usage.total_tokens ?? promptTokens + completionTokens,
    },
    costUsd: estimateCost(def, promptTokens, completionTokens),
    latencyMs: Date.now() - start,
    toolCalls: (choice?.message?.tool_calls ?? []).map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: tc.function.arguments,
    })),
    raw: res,
  };
}

// ===========================================================================
// Streaming chat (Server-Sent Events style)
// ===========================================================================
export async function* streamChat(
  request: ChatRequest,
  overrideKey?: string,
): AsyncGenerator<StreamChunk, ChatResponse, unknown> {
  const def = getModel(request.model);
  if (!def) throw new Error(`Unknown model: ${request.model}`);

  const client = getOpenAICompatibleClient(def.provider, overrideKey);
  const start = Date.now();

  const stream = await client.chat.completions.create({
    model: request.model,
    messages: request.messages as OpenAI.Chat.ChatCompletionMessageParam[],
    temperature: request.temperature ?? 0.7,
    max_tokens: request.maxTokens ?? 4096,
    top_p: request.topP,
    frequency_penalty: request.frequencyPenalty,
    presence_penalty: request.presencePenalty,
    stop: request.stop,
    tools: request.tools as OpenAI.Chat.ChatCompletionTool[] | undefined,
    tool_choice: request.toolChoice as OpenAI.Chat.ChatCompletionCreateParams['tool_choice'],
    response_format: request.responseFormat as OpenAI.Chat.ChatCompletionCreateParams['response_format'],
    user: request.user,
    stream: true,
    stream_options: { include_usage: true },
  });

  let full = '';
  let finishReason = 'stop';
  let promptTokens = 0;
  let completionTokens = 0;
  const toolCalls: Array<{ id: string; name: string; arguments: string }> = [];

  for await (const chunk of stream) {
    const choice = chunk.choices?.[0];
    if (choice?.delta?.content) {
      full += choice.delta.content;
      yield { type: 'content', content: choice.delta.content };
    }
    if (choice?.delta?.tool_calls) {
      for (const tc of choice.delta.tool_calls) {
        const idx = tc.index ?? 0;
        if (!toolCalls[idx]) {
          toolCalls[idx] = { id: tc.id ?? '', name: tc.function?.name ?? '', arguments: '' };
        }
        if (tc.function?.arguments) toolCalls[idx].arguments += tc.function.arguments;
        if (tc.function?.name) toolCalls[idx].name = tc.function.name;
        if (tc.id) toolCalls[idx].id = tc.id;
      }
    }
    if (choice?.finish_reason) {
      finishReason = choice.finish_reason;
    }
    if (chunk.usage) {
      promptTokens = chunk.usage.prompt_tokens ?? 0;
      completionTokens = chunk.usage.completion_tokens ?? 0;
    }
  }

  const final: ChatResponse = {
    id: 'stream',
    model: request.model,
    provider: def.provider,
    content: full,
    finishReason,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    },
    costUsd: estimateCost(def, promptTokens, completionTokens),
    latencyMs: Date.now() - start,
    toolCalls: toolCalls.filter((t) => t.name),
  };

  yield { type: 'finish', usage: final.usage, finishReason };
  return final;
}

// ===========================================================================
// Embeddings
// ===========================================================================
export async function embed(text: string, model = 'text-embedding-3-small', overrideKey?: string): Promise<number[]> {
  const apiKey = overrideKey ?? getEnv('OPENAI_API_KEY') ?? getEnv('TOKENROUTER_API_KEY');
  const baseURL = getEnv('OPENAI_BASE_URL') ?? getEnv('TOKENROUTER_BASE_URL', 'https://api.tokenrouter.com/v1');
  const client = new OpenAI({ apiKey, baseURL });
  const res = await client.embeddings.create({ model, input: text });
  return res.data[0].embedding;
}

export async function embedMany(texts: string[], model = 'text-embedding-3-small', overrideKey?: string): Promise<number[][]> {
  const apiKey = overrideKey ?? getEnv('OPENAI_API_KEY') ?? getEnv('TOKENROUTER_API_KEY');
  const baseURL = getEnv('OPENAI_BASE_URL') ?? getEnv('TOKENROUTER_BASE_URL', 'https://api.tokenrouter.com/v1');
  const client = new OpenAI({ apiKey, baseURL });
  const res = await client.embeddings.create({ model, input: texts });
  return res.data.map((d) => d.embedding);
}

export { MODELS, getModel, getProviderForModel } from './models';
export type { ModelDefinition, Provider };
