PRAGMA foreign_keys = ON;
CREATE TABLE family_accounts (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL
);
CREATE TABLE family_sessions (
  hash TEXT PRIMARY KEY,
  account TEXT NOT NULL REFERENCES family_accounts(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
CREATE INDEX family_expiry ON family_sessions(expires);
CREATE TABLE family_saves (
  account TEXT NOT NULL REFERENCES family_accounts(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  saved INTEGER NOT NULL,
  PRIMARY KEY (account,slug)
);
CREATE TABLE family_challenges (
  hash TEXT PRIMARY KEY,
  identity TEXT NOT NULL,
  answer TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL
);
CREATE TABLE family_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX family_session_owner ON family_sessions(account);
CREATE INDEX family_challenge_expiry ON family_challenges(expires);
CREATE INDEX family_limit_expiry ON family_limits(expires);
CREATE TABLE family_learning (
  account TEXT NOT NULL REFERENCES family_accounts(id) ON DELETE CASCADE,
  day INTEGER NOT NULL,
  correct INTEGER NOT NULL CHECK(correct BETWEEN 0 AND 9999),
  practice INTEGER NOT NULL CHECK(practice BETWEEN 0 AND 7),
  PRIMARY KEY(account,day)
);
