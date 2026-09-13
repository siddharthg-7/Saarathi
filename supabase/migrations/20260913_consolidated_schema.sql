-- ==============================================================================
-- Saarathi OS: Consolidated Database Schema
-- Unified schema replacing multi-service paper warehousing with single Supabase project
-- Includes: Tasks, Goals, Memories (pgvector), Chat History, Telemetry, Checkpoints
-- ==============================================================================

-- 1. Enable required Postgres extensions
create extension if not exists "uuid-ossp";
create extension if not exists "vector";

-- 2. Tasks Table (Core Task Engine)
create table if not exists public.tasks (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    title text not null,
    category text default 'General',
    priority text default 'Medium',
    energy_required text default 'Medium',
    estimated_duration integer default 30,
    deadline timestamp with time zone,
    postpone_count integer default 0,
    status text default 'pending', -- 'pending', 'in_progress', 'completed', 'cancelled'
    ai_summary text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_tasks_deadline on public.tasks(user_id, deadline);

-- 3. Goals & Milestones
create table if not exists public.goals (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    title text not null,
    category text default 'Career',
    target_date timestamp with time zone,
    status text default 'active',
    milestones jsonb default '[]'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_goals_user on public.goals(user_id);

-- 4. Long-term Memories with Vector Embeddings (pgvector)
create table if not exists public.saarathi_memories (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    content text not null,
    source_type text default 'explicit', -- 'explicit', 'chat_extracted', 'reflection'
    importance real default 0.5,
    embedding vector(768),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_memories_user on public.saarathi_memories(user_id);
-- HNSW index for sub-10ms similarity searches
create index if not exists idx_memories_embedding on public.saarathi_memories
using hnsw (embedding vector_cosine_ops)
with (m = 16, ef_construction = 64);

-- 5. Chat History
create table if not exists public.chat_history (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    role text not null, -- 'user', 'assistant', 'system'
    content text not null,
    context_snapshot jsonb default '{}'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_chat_history_user on public.chat_history(user_id, created_at desc);

-- 6. Telemetry & Analytics Events
create table if not exists public.telemetry_events (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    event_type text not null,
    payload jsonb default '{}'::jsonb,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_telemetry_user on public.telemetry_events(user_id, created_at desc);

-- 7. Brain Dump Checkpoints
create table if not exists public.brain_dump_checkpoints (
    id text primary key default gen_random_uuid()::text,
    user_id text not null,
    stage text not null, -- 'audio_saved', 'transcribed', 'synced', 'failed'
    raw_transcript text,
    extracted_tasks jsonb default '[]'::jsonb,
    audio_checksum text,
    error_code text,
    error_message text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists idx_checkpoints_user on public.brain_dump_checkpoints(user_id);

-- ==============================================================================
-- Row-Level Security (RLS) Policies
-- Strict isolation ensuring users can only read and write their own data
-- ==============================================================================

alter table public.tasks enable row level security;
alter table public.goals enable row level security;
alter table public.saarathi_memories enable row level security;
alter table public.chat_history enable row level security;
alter table public.telemetry_events enable row level security;
alter table public.brain_dump_checkpoints enable row level security;

-- Tasks Policies
create policy "Users can view own tasks"
on public.tasks for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own tasks"
on public.tasks for insert
to authenticated
with check ((select auth.uid())::text = user_id);

create policy "Users can update own tasks"
on public.tasks for update
to authenticated
using ((select auth.uid())::text = user_id)
with check ((select auth.uid())::text = user_id);

create policy "Users can delete own tasks"
on public.tasks for delete
to authenticated
using ((select auth.uid())::text = user_id);

-- Goals Policies
create policy "Users can view own goals"
on public.goals for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own goals"
on public.goals for insert
to authenticated
with check ((select auth.uid())::text = user_id);

create policy "Users can update own goals"
on public.goals for update
to authenticated
using ((select auth.uid())::text = user_id)
with check ((select auth.uid())::text = user_id);

create policy "Users can delete own goals"
on public.goals for delete
to authenticated
using ((select auth.uid())::text = user_id);

-- Memories Policies
create policy "Users can view own memories"
on public.saarathi_memories for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own memories"
on public.saarathi_memories for insert
to authenticated
with check ((select auth.uid())::text = user_id);

create policy "Users can update own memories"
on public.saarathi_memories for update
to authenticated
using ((select auth.uid())::text = user_id)
with check ((select auth.uid())::text = user_id);

create policy "Users can delete own memories"
on public.saarathi_memories for delete
to authenticated
using ((select auth.uid())::text = user_id);

-- Chat History Policies
create policy "Users can view own chat history"
on public.chat_history for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own chat history"
on public.chat_history for insert
to authenticated
with check ((select auth.uid())::text = user_id);

-- Telemetry Policies
create policy "Users can view own telemetry"
on public.telemetry_events for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own telemetry"
on public.telemetry_events for insert
to authenticated
with check ((select auth.uid())::text = user_id);

-- Checkpoints Policies
create policy "Users can view own checkpoints"
on public.brain_dump_checkpoints for select
to authenticated
using ((select auth.uid())::text = user_id);

create policy "Users can insert own checkpoints"
on public.brain_dump_checkpoints for insert
to authenticated
with check ((select auth.uid())::text = user_id);

create policy "Users can update own checkpoints"
on public.brain_dump_checkpoints for update
to authenticated
using ((select auth.uid())::text = user_id)
with check ((select auth.uid())::text = user_id);

-- ==============================================================================
-- Realtime Subscriptions
-- ==============================================================================
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tasks') then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
