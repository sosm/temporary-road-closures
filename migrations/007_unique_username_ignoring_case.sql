CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_lower ON users (lower(username COLLATE "C"));
