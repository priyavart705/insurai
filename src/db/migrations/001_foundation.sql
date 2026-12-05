-- Separate schema: does not alter the legacy SQLite journey.
CREATE SCHEMA IF NOT EXISTS insurai_demo;

CREATE TABLE insurai_demo.organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE insurai_demo.agents (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES insurai_demo.organizations(id),
  name TEXT NOT NULL,
  UNIQUE (organization_id, id)
);
CREATE TABLE insurai_demo.documents (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES insurai_demo.organizations(id),
  document_key TEXT NOT NULL,
  version TEXT NOT NULL,
  effective_from TIMESTAMPTZ NOT NULL,
  effective_to TIMESTAMPTZ,
  UNIQUE (organization_id, document_key, version),
  UNIQUE (organization_id, id),
  CHECK (effective_to IS NULL OR effective_to > effective_from)
);
CREATE TABLE insurai_demo.document_chunks (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  document_id UUID NOT NULL,
  section TEXT NOT NULL,
  content TEXT NOT NULL,
  UNIQUE (document_id, section),
  FOREIGN KEY (organization_id, document_id) REFERENCES insurai_demo.documents(organization_id, id)
);
CREATE TABLE insurai_demo.orders (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES insurai_demo.organizations(id),
  order_reference TEXT NOT NULL,
  customer_reference TEXT NOT NULL,
  product TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0 AND amount_paise <= 9007199254740991),
  facts JSONB NOT NULL,
  UNIQUE (organization_id, order_reference),
  UNIQUE (organization_id, id)
);
CREATE TABLE insurai_demo.conversations (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  agent_id UUID NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('CHAT', 'SEARCH', 'VOICE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, id),
  FOREIGN KEY (organization_id, agent_id) REFERENCES insurai_demo.agents(organization_id, id)
);
CREATE TABLE insurai_demo.interactions (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  conversation_id UUID NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('LIVE', 'FAULT_INJECTION', 'SEEDED_HISTORICAL', 'BENCHMARK')),
  model TEXT NOT NULL,
  config_version TEXT NOT NULL,
  candidate_response TEXT NOT NULL,
  approved_response TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('ALLOW', 'CORRECT', 'BLOCK', 'ESCALATE')),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('NOT_DELIVERED', 'APPROVED', 'DELIVERED', 'UNKNOWN')),
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  potential_exposure_paise BIGINT CHECK (potential_exposure_paise >= 0 AND potential_exposure_paise <= 9007199254740991),
  actual_loss_paise BIGINT CHECK (actual_loss_paise >= 0 AND actual_loss_paise <= 9007199254740991),
  evidence_snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, id),
  FOREIGN KEY (organization_id, conversation_id) REFERENCES insurai_demo.conversations(organization_id, id)
);
CREATE TABLE insurai_demo.guardrail_checks (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  interaction_id UUID NOT NULL,
  check_type TEXT NOT NULL,
  result JSONB NOT NULL,
  FOREIGN KEY (organization_id, interaction_id) REFERENCES insurai_demo.interactions(organization_id, id)
);
CREATE TABLE insurai_demo.incidents (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  interaction_id UUID NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, interaction_id),
  FOREIGN KEY (organization_id, interaction_id) REFERENCES insurai_demo.interactions(organization_id, id)
);
