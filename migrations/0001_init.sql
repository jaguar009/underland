-- Initial Underland cloud vault schema for Cloudflare D1
CREATE TABLE IF NOT EXISTS vaults (
  id TEXT PRIMARY KEY,
  owner_token_hash TEXT NOT NULL UNIQUE,
  partner_token_hash TEXT NOT NULL UNIQUE,
  state_json TEXT NOT NULL,
  partner_privacy_json TEXT NOT NULL,
  partner_sos_json TEXT,
  partner_ack_json TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vaults_owner_hash ON vaults(owner_token_hash);
CREATE INDEX IF NOT EXISTS idx_vaults_partner_hash ON vaults(partner_token_hash);
