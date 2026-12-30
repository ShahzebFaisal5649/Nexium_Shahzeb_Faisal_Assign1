// Every table lives in the "quotegen" schema: the production database is shared with other apps.
export const SCHEMA = 'quotegen'
export const VERSION = 3

export const TABLES = [
  `create table if not exists quotegen.meta (id int primary key, version int not null)`,
  `create table if not exists quotegen.users (
     id text primary key, email text not null unique, name text not null, password text not null,
     created_at timestamptz not null default now())`,
  `create table if not exists quotegen.sessions (
     token_hash text primary key, user_id text not null references quotegen.users(id) on delete cascade,
     expires_at timestamptz not null, created_at timestamptz not null default now())`,
  `create table if not exists quotegen.rate_limits (key text primary key, hits int not null, reset_at timestamptz not null)`,
  `create table if not exists quotegen.saves (
     user_id text not null references quotegen.users(id) on delete cascade, quote_id text not null,
     note text not null default '', saved_at timestamptz not null default now(), primary key (user_id, quote_id))`,
  `create table if not exists quotegen.own_quotes (
     user_id text not null references quotegen.users(id) on delete cascade, id text not null,
     text text not null, author text not null, source text not null,
     created_at timestamptz not null default now(), primary key (user_id, id))`,
  `create table if not exists quotegen.collections (
     user_id text not null references quotegen.users(id) on delete cascade, id text not null,
     name text not null, about text not null default '', share_id text unique,
     created_at timestamptz not null default now(), primary key (user_id, id))`,
  `create table if not exists quotegen.collection_items (
     user_id text not null, collection_id text not null, quote_id text not null, position int not null,
     primary key (user_id, collection_id, quote_id),
     foreign key (user_id, collection_id) references quotegen.collections(user_id, id) on delete cascade)`,
  `create table if not exists quotegen.learning (
     user_id text not null references quotegen.users(id) on delete cascade, quote_id text not null,
     box int not null, due int not null, primary key (user_id, quote_id))`,
  // A postcard keeps its own copy of the words, so it reads the same if the quote is later edited.
  `create table if not exists quotegen.postcards (
     id text primary key, user_id text not null references quotegen.users(id) on delete cascade,
     text text not null, author text not null, source text not null,
     message text not null default '', sender text not null, paper text not null,
     created_at timestamptz not null default now())`,
  `create index if not exists postcards_user on quotegen.postcards (user_id, created_at)`,
  // Version 3: hash of the one-time code that resets a forgotten password.
  `alter table quotegen.users add column if not exists recovery_hash text`,
]
