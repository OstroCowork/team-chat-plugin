-- @up
CREATE TABLE IF NOT EXISTS plugin_team_chat_plugin__groups (
  conversation_id TEXT PRIMARY KEY,
  orchestrator_id TEXT NOT NULL DEFAULT 'direct',
  orchestrator_name TEXT NOT NULL DEFAULT 'Direct',
  project_name TEXT NOT NULL DEFAULT '',
  workspace_path TEXT NOT NULL DEFAULT '',
  locked INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plugin_team_chat_plugin__members (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  human_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  stage_id TEXT NOT NULL DEFAULT '',
  stage_name TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'agent',
  avatar_color TEXT NOT NULL DEFAULT '#6366f1',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_plugin_team_chat_plugin__mem_conv
  ON plugin_team_chat_plugin__members (conversation_id, sort_order);

CREATE TABLE IF NOT EXISTS plugin_team_chat_plugin__messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  sender_role TEXT NOT NULL DEFAULT '',
  sender_kind TEXT NOT NULL DEFAULT 'agent',
  sender_color TEXT NOT NULL DEFAULT '#6366f1',
  recipient TEXT NOT NULL DEFAULT 'team',
  short_summary TEXT NOT NULL,
  long_observation TEXT NOT NULL,
  cards_json TEXT NOT NULL DEFAULT '[]',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plugin_team_chat_plugin__msg_conv_seq
  ON plugin_team_chat_plugin__messages (conversation_id, seq, created_at);

-- @down
DROP INDEX IF EXISTS idx_plugin_team_chat_plugin__msg_conv_seq;
DROP TABLE IF EXISTS plugin_team_chat_plugin__messages;
DROP INDEX IF EXISTS idx_plugin_team_chat_plugin__mem_conv;
DROP TABLE IF EXISTS plugin_team_chat_plugin__members;
DROP TABLE IF EXISTS plugin_team_chat_plugin__groups;
