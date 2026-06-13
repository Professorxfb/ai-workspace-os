-- ===========================================================================
-- AI Workspace OS - Supabase Database Schema
-- Author: Mahbubur Rahman (facebook.com/mrlfb)
-- ===========================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ===========================================================================
-- USERS / PROFILES
-- ===========================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  avatar_url text,
  username text unique,
  bio text,
  timezone text default 'UTC',
  locale text default 'en',
  preferences jsonb default '{}'::jsonb,
  plan text default 'free' check (plan in ('free','pro','team','enterprise')),
  storage_used bigint default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_profiles_email on public.profiles(email);

-- ===========================================================================
-- FOLDERS (chat organization)
-- ===========================================================================
create table if not exists public.folders (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text default '#6366f1',
  icon text default 'folder',
  parent_id uuid references public.folders(id) on delete cascade,
  position int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_folders_user on public.folders(user_id);

-- ===========================================================================
-- CONVERSATIONS
-- ===========================================================================
create table if not exists public.conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  title text not null default 'New Chat',
  model text not null default 'MiniMax-M3',
  provider text not null default 'tokenrouter',
  persona_id uuid,
  system_prompt text,
  temperature real default 0.7,
  max_tokens int default 4096,
  is_pinned boolean default false,
  is_favorite boolean default false,
  is_archived boolean default false,
  is_temporary boolean default false,
  is_shared boolean default false,
  share_token text unique,
  total_messages int default 0,
  total_tokens int default 0,
  last_message_at timestamptz,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_conversations_user on public.conversations(user_id);
create index if not exists idx_conversations_folder on public.conversations(folder_id);
create index if not exists idx_conversations_pinned on public.conversations(user_id, is_pinned desc, updated_at desc);
create index if not exists idx_conversations_search on public.conversations using gin(to_tsvector('english', title));

-- ===========================================================================
-- MESSAGES
-- ===========================================================================
create table if not exists public.messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant','system','tool')),
  content text not null,
  model text,
  provider text,
  tokens_input int default 0,
  tokens_output int default 0,
  tokens_total int default 0,
  cost_usd numeric(10,6) default 0,
  latency_ms int default 0,
  finish_reason text,
  parent_id uuid references public.messages(id) on delete set null,
  branch_index int default 0,
  artifacts jsonb default '[]'::jsonb,
  citations jsonb default '[]'::jsonb,
  attachments jsonb default '[]'::jsonb,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at);
create index if not exists idx_messages_user on public.messages(user_id);

-- ===========================================================================
-- ATTACHMENTS (file metadata)
-- ===========================================================================
create table if not exists public.attachments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  filename text not null,
  mime_type text not null,
  size_bytes bigint not null,
  storage_path text not null,
  public_url text,
  kind text check (kind in ('image','pdf','docx','txt','md','audio','video','other')),
  extracted_text text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_attachments_user on public.attachments(user_id);

-- ===========================================================================
-- PROMPTS (prompt library)
-- ===========================================================================
create table if not exists public.prompts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  description text,
  content text not null,
  category text default 'general',
  tags text[] default '{}',
  is_favorite boolean default false,
  is_public boolean default false,
  variables jsonb default '[]'::jsonb,
  usage_count int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_prompts_user on public.prompts(user_id);
create index if not exists idx_prompts_category on public.prompts(category);
create index if not exists idx_prompts_search on public.prompts using gin(to_tsvector('english', title || ' ' || coalesce(description,'') || ' ' || content));

-- ===========================================================================
-- MEMORIES (long-term user memory)
-- ===========================================================================
create table if not exists public.memories (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('preference','fact','style','instruction','context','contact','goal','other')),
  key text not null,
  value text not null,
  source text check (source in ('user','ai','inferred','imported')),
  importance int default 5 check (importance between 1 and 10),
  is_active boolean default true,
  expires_at timestamptz,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, key)
);

create index if not exists idx_memories_user on public.memories(user_id, is_active);
create index if not exists idx_memories_category on public.memories(user_id, category);

-- ===========================================================================
-- PERSONAS
-- ===========================================================================
create table if not exists public.personas (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  avatar text default '🤖',
  system_prompt text not null,
  temperature real default 0.7,
  model text,
  is_builtin boolean default false,
  is_public boolean default false,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_personas_user on public.personas(user_id);
create index if not exists idx_personas_slug on public.personas(slug);

-- ===========================================================================
-- KNOWLEDGE BASES
-- ===========================================================================
create table if not exists public.knowledge_bases (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  icon text default '📚',
  color text default '#6366f1',
  visibility text default 'private' check (visibility in ('private','public','team')),
  embedding_model text default 'text-embedding-3-small',
  chunk_size int default 1000,
  chunk_overlap int default 200,
  total_documents int default 0,
  total_chunks int default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_kb_user on public.knowledge_bases(user_id);

-- ===========================================================================
-- DOCUMENTS (in knowledge base)
-- ===========================================================================
create table if not exists public.documents (
  id uuid primary key default uuid_generate_v4(),
  kb_id uuid not null references public.knowledge_bases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source text check (source in ('upload','url','youtube','github','note','web')),
  source_url text,
  mime_type text,
  size_bytes bigint default 0,
  status text default 'pending' check (status in ('pending','processing','ready','failed')),
  error text,
  total_chunks int default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_documents_kb on public.documents(kb_id);

-- ===========================================================================
-- CHUNKS (with vector embeddings for RAG)
-- ===========================================================================
create table if not exists public.chunks (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references public.documents(id) on delete cascade,
  kb_id uuid not null references public.knowledge_bases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  embedding vector(1536),
  position int not null,
  tokens int default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_chunks_document on public.chunks(document_id);
create index if not exists idx_chunks_kb on public.chunks(kb_id);
create index if not exists idx_chunks_embedding on public.chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- ===========================================================================
-- NOTES
-- ===========================================================================
create table if not exists public.notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text default 'Untitled',
  content text default '',
  icon text default '📝',
  folder text default 'default',
  is_pinned boolean default false,
  is_favorite boolean default false,
  is_archived boolean default false,
  tags text[] default '{}',
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_notes_user on public.notes(user_id, is_archived);
create index if not exists idx_notes_search on public.notes using gin(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(content,'')));

-- ===========================================================================
-- DOCUMENTS (workspace documents / generated outputs)
-- ===========================================================================
create table if not exists public.workspace_documents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text check (kind in ('article','report','blog','email','code','summary','transcript','other')),
  content text not null,
  format text default 'markdown' check (format in ('markdown','html','plaintext','code','json')),
  conversation_id uuid references public.conversations(id) on delete set null,
  tags text[] default '{}',
  is_favorite boolean default false,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_workspace_docs_user on public.workspace_documents(user_id);

-- ===========================================================================
-- AGENTS
-- ===========================================================================
create table if not exists public.agents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  icon text default '🤖',
  category text default 'general',
  system_prompt text not null,
  tools text[] default '{}',
  model text default 'MiniMax-M3',
  temperature real default 0.7,
  max_iterations int default 10,
  is_builtin boolean default false,
  is_public boolean default false,
  run_count int default 0,
  config jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_agents_user on public.agents(user_id);
create index if not exists idx_agents_category on public.agents(category);

-- ===========================================================================
-- AGENT RUNS
-- ===========================================================================
create table if not exists public.agent_runs (
  id uuid primary key default uuid_generate_v4(),
  agent_id uuid not null references public.agents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  input text not null,
  output text,
  status text default 'running' check (status in ('running','completed','failed','cancelled')),
  steps jsonb default '[]'::jsonb,
  tokens_used int default 0,
  duration_ms int default 0,
  error text,
  started_at timestamptz default now(),
  finished_at timestamptz
);

create index if not exists idx_agent_runs_user on public.agent_runs(user_id, started_at desc);

-- ===========================================================================
-- API KEYS (encrypted)
-- ===========================================================================
create table if not exists public.api_keys (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('tokenrouter','openrouter','gemini','openai','anthropic','custom')),
  label text,
  encrypted_key text not null,
  key_hint text,
  is_default boolean default false,
  last_used_at timestamptz,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, provider, label)
);

create index if not exists idx_api_keys_user on public.api_keys(user_id);

-- ===========================================================================
-- USAGE LOGS (analytics)
-- ===========================================================================
create table if not exists public.usage_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  model text not null,
  feature text,
  tokens_input int default 0,
  tokens_output int default 0,
  tokens_total int default 0,
  cost_usd numeric(10,6) default 0,
  latency_ms int default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_usage_user_date on public.usage_logs(user_id, created_at desc);
create index if not exists idx_usage_model on public.usage_logs(user_id, model);

-- ===========================================================================
-- BOOKMARKS
-- ===========================================================================
create table if not exists public.bookmarks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  title text,
  description text,
  image_url text,
  tags text[] default '{}',
  created_at timestamptz default now()
);

create index if not exists idx_bookmarks_user on public.bookmarks(user_id);

-- ===========================================================================
-- ACTIVITY LOG
-- ===========================================================================
create table if not exists public.activity_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_activity_user on public.activity_log(user_id, created_at desc);

-- ===========================================================================
-- ROW LEVEL SECURITY
-- ===========================================================================
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.attachments enable row level security;
alter table public.prompts enable row level security;
alter table public.memories enable row level security;
alter table public.personas enable row level security;
alter table public.knowledge_bases enable row level security;
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
alter table public.notes enable row level security;
alter table public.workspace_documents enable row level security;
alter table public.agents enable row level security;
alter table public.agent_runs enable row level security;
alter table public.api_keys enable row level security;
alter table public.usage_logs enable row level security;
alter table public.bookmarks enable row level security;
alter table public.activity_log enable row level security;

-- RLS Policies: each user can only manage their own rows
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users manage own folders" on public.folders for all using (auth.uid() = user_id);
create policy "Users manage own conversations" on public.conversations for all using (auth.uid() = user_id);
create policy "Users manage own messages" on public.messages for all using (auth.uid() = user_id);
create policy "Users manage own attachments" on public.attachments for all using (auth.uid() = user_id);
create policy "Users manage own prompts" on public.prompts for all using (auth.uid() = user_id or is_public = true);
create policy "Users manage own memories" on public.memories for all using (auth.uid() = user_id);
create policy "Users manage own personas" on public.personas for all using (auth.uid() = user_id or is_public = true or is_builtin = true);
create policy "Users manage own kb" on public.knowledge_bases for all using (auth.uid() = user_id);
create policy "Users manage own documents" on public.documents for all using (auth.uid() = user_id);
create policy "Users manage own chunks" on public.chunks for all using (auth.uid() = user_id);
create policy "Users manage own notes" on public.notes for all using (auth.uid() = user_id);
create policy "Users manage own workspace docs" on public.workspace_documents for all using (auth.uid() = user_id);
create policy "Users manage own agents" on public.agents for all using (auth.uid() = user_id or is_public = true or is_builtin = true);
create policy "Users manage own agent runs" on public.agent_runs for all using (auth.uid() = user_id);
create policy "Users manage own api keys" on public.api_keys for all using (auth.uid() = user_id);
create policy "Users view own usage" on public.usage_logs for select using (auth.uid() = user_id);
create policy "Users manage own bookmarks" on public.bookmarks for all using (auth.uid() = user_id);
create policy "Users view own activity" on public.activity_log for select using (auth.uid() = user_id);

-- ===========================================================================
-- TRIGGERS
-- ===========================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  for t in select unnest(array['profiles','folders','conversations','prompts','memories','personas','knowledge_bases','documents','notes','workspace_documents','agents','api_keys']) loop
    execute format('drop trigger if exists trg_touch_%I on public.%I', t, t);
    execute format('create trigger trg_touch_%I before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end$$;

-- ===========================================================================
-- RPC: vector similarity search for RAG
-- ===========================================================================
create or replace function public.match_chunks(
  p_kb_id uuid,
  p_query_embedding vector(1536),
  p_match_count int default 8,
  p_threshold float default 0.7
)
returns table (
  id uuid,
  document_id uuid,
  content text,
  similarity float,
  metadata jsonb
)
language plpgsql
as $$
begin
  return query
  select
    c.id,
    c.document_id,
    c.content,
    1 - (c.embedding <=> p_query_embedding) as similarity,
    c.metadata
  from public.chunks c
  where c.kb_id = p_kb_id
    and 1 - (c.embedding <=> p_query_embedding) > p_threshold
  order by c.embedding <=> p_query_embedding
  limit p_match_count;
end;
$$;
