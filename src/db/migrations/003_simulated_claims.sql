-- Separate, non-binding synthetic claim records. No real insurance or payment.
CREATE UNIQUE INDEX incidents_org_id_unique ON insurai_demo.incidents (organization_id, id);

CREATE TABLE insurai_demo.simulated_claim_evidence (
  incident_id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  order_id UUID NOT NULL,
  event_at TIMESTAMPTZ NOT NULL,
  eligible_event BOOLEAN,
  policy_id UUID NOT NULL,
  policy_effective_from TIMESTAMPTZ NOT NULL,
  policy_effective_to TIMESTAMPTZ NOT NULL,
  covered BOOLEAN,
  excluded BOOLEAN,
  deductible_paise BIGINT NOT NULL CHECK (deductible_paise BETWEEN 0 AND 9007199254740991),
  remaining_limit_paise BIGINT NOT NULL CHECK (remaining_limit_paise BETWEEN 0 AND 9007199254740991),
  reliance_id UUID NOT NULL,
  reliance_at TIMESTAMPTZ NOT NULL,
  compensation_id UUID NOT NULL,
  compensation_at TIMESTAMPTZ NOT NULL,
  compensation_paise BIGINT NOT NULL CHECK (compensation_paise BETWEEN 0 AND 9007199254740991),
  FOREIGN KEY (organization_id, incident_id) REFERENCES insurai_demo.incidents(organization_id, id),
  FOREIGN KEY (organization_id, order_id) REFERENCES insurai_demo.orders(organization_id, id)
);

CREATE TABLE insurai_demo.simulated_claims (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  incident_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assessment JSONB NOT NULL,
  UNIQUE (organization_id, incident_id),
  FOREIGN KEY (organization_id, incident_id) REFERENCES insurai_demo.incidents(organization_id, id)
);

CREATE TABLE insurai_demo.simulated_claim_requests (
  organization_id UUID NOT NULL,
  agent_id UUID NOT NULL,
  idempotency_key TEXT NOT NULL,
  incident_id UUID NOT NULL,
  PRIMARY KEY (organization_id, agent_id, idempotency_key),
  FOREIGN KEY (organization_id, agent_id) REFERENCES insurai_demo.agents(organization_id, id),
  FOREIGN KEY (organization_id, incident_id) REFERENCES insurai_demo.incidents(organization_id, id)
);
