-- Durable reservations for the synthetic extension; legacy SQLite is unchanged.
-- A pending reservation is never automatically expired or reissued.
CREATE TABLE insurai_demo.interaction_requests (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  agent_id UUID NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('chat', 'search')),
  idempotency_key TEXT NOT NULL CHECK (length(idempotency_key) BETWEEN 1 AND 128),
  request_hash TEXT NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  state TEXT NOT NULL CHECK (state IN ('PENDING', 'COMPLETED')),
  interaction_id UUID,
  response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE (organization_id, agent_id, operation, idempotency_key),
  FOREIGN KEY (organization_id, agent_id) REFERENCES insurai_demo.agents(organization_id, id),
  FOREIGN KEY (organization_id, interaction_id) REFERENCES insurai_demo.interactions(organization_id, id),
  CHECK ((state = 'PENDING' AND interaction_id IS NULL AND response IS NULL AND completed_at IS NULL)
      OR (state = 'COMPLETED' AND interaction_id IS NOT NULL AND response IS NOT NULL AND jsonb_typeof(response) = 'object' AND completed_at IS NOT NULL))
);
