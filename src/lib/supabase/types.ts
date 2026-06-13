/**
 * Database types (re-export of generated types)
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  username: string | null;
  bio: string | null;
  timezone: string;
  locale: string;
  preferences: Json;
  plan: 'free' | 'pro' | 'team' | 'enterprise';
  storage_used: number;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  model: string;
  provider: string;
  persona_id: string | null;
  system_prompt: string | null;
  temperature: number;
  max_tokens: number;
  is_pinned: boolean;
  is_favorite: boolean;
  is_archived: boolean;
  is_temporary: boolean;
  is_shared: boolean;
  share_token: string | null;
  total_messages: number;
  total_tokens: number;
  last_message_at: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  model: string | null;
  provider: string | null;
  tokens_input: number;
  tokens_output: number;
  tokens_total: number;
  cost_usd: number;
  latency_ms: number;
  finish_reason: string | null;
  parent_id: string | null;
  branch_index: number;
  artifacts: Json;
  citations: Json;
  attachments: Json;
  metadata: Json;
  created_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  parent_id: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Prompt {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  content: string;
  category: string;
  tags: string[];
  is_favorite: boolean;
  is_public: boolean;
  variables: Json;
  usage_count: number;
  created_at: string;
  updated_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  category: string;
  key: string;
  value: string;
  source: 'user' | 'ai' | 'inferred' | 'imported';
  importance: number;
  is_active: boolean;
  expires_at: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Persona {
  id: string;
  user_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  avatar: string;
  system_prompt: string;
  temperature: number;
  model: string | null;
  is_builtin: boolean;
  is_public: boolean;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeBase {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  visibility: 'private' | 'public' | 'team';
  embedding_model: string;
  chunk_size: number;
  chunk_overlap: number;
  total_documents: number;
  total_chunks: number;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface DocumentRecord {
  id: string;
  kb_id: string;
  user_id: string;
  title: string;
  source: 'upload' | 'url' | 'youtube' | 'github' | 'note' | 'web';
  source_url: string | null;
  mime_type: string | null;
  size_bytes: number;
  status: 'pending' | 'processing' | 'ready' | 'failed';
  error: string | null;
  total_chunks: number;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  icon: string;
  folder: string;
  is_pinned: boolean;
  is_favorite: boolean;
  is_archived: boolean;
  tags: string[];
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  user_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  category: string;
  system_prompt: string;
  tools: string[];
  model: string;
  temperature: number;
  max_iterations: number;
  is_builtin: boolean;
  is_public: boolean;
  run_count: number;
  config: Json;
  created_at: string;
  updated_at: string;
}

export interface AgentRun {
  id: string;
  agent_id: string;
  user_id: string;
  input: string;
  output: string | null;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  steps: Json;
  tokens_used: number;
  duration_ms: number;
  error: string | null;
  started_at: string;
  finished_at: string | null;
}

export interface ApiKey {
  id: string;
  user_id: string;
  provider: string;
  label: string | null;
  encrypted_key: string;
  key_hint: string | null;
  is_default: boolean;
  last_used_at: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface UsageLog {
  id: string;
  user_id: string;
  provider: string;
  model: string;
  feature: string | null;
  tokens_input: number;
  tokens_output: number;
  tokens_total: number;
  cost_usd: number;
  latency_ms: number;
  metadata: Json;
  created_at: string;
}

export interface Bookmark {
  id: string;
  user_id: string;
  url: string;
  title: string | null;
  description: string | null;
  image_url: string | null;
  tags: string[];
  created_at: string;
}

export interface Attachment {
  id: string;
  user_id: string;
  message_id: string | null;
  conversation_id: string | null;
  filename: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  public_url: string | null;
  kind: 'image' | 'pdf' | 'docx' | 'txt' | 'md' | 'audio' | 'video' | 'other';
  extracted_text: string | null;
  metadata: Json;
  created_at: string;
}
