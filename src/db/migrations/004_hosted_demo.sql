-- Isolated synthetic operator demo: durable request deduplication and login throttling.
CREATE TABLE insurai_demo.hosted_requests (
  id UUID PRIMARY KEY,
  request_key UUID NOT NULL UNIQUE,
  request_hash TEXT NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  request JSONB NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('PENDING', 'COMPLETED')),
  response JSONB,
  evidence JSONB,
  provider_call BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  CHECK ((state = 'PENDING' AND response IS NULL AND completed_at IS NULL)
      OR (state = 'COMPLETED' AND response IS NOT NULL AND completed_at IS NOT NULL))
);
CREATE INDEX hosted_requests_created_at ON insurai_demo.hosted_requests (created_at);

CREATE TABLE insurai_demo.hosted_login_attempts (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX hosted_login_attempts_created_at ON insurai_demo.hosted_login_attempts (created_at);
