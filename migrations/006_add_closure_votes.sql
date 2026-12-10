CREATE TABLE IF NOT EXISTS closure_votes (
    id SERIAL PRIMARY KEY,
    closure_id INTEGER NOT NULL REFERENCES closures(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    value SMALLINT NOT NULL CHECK (value IN (-1, 1)),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    CONSTRAINT uq_closure_votes_closure_user UNIQUE (closure_id, user_id)
);

CREATE INDEX IF NOT EXISTS ix_closure_votes_user_id ON closure_votes (user_id);
