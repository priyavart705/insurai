import { DatabaseSync } from "node:sqlite";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { BOT_RULES, CAUSE_KEY, FROZEN_POLICY, QUOTE_AT } from "@/engine/cases";
import { hashText } from "@/engine/decide";
import type { Evidence, Message } from "@/engine/types";

export type StoredClaim = {
  id: string;
  quoteId: string;
  merchantId: string;
  merchantName: string;
  caseId: string;
  incident: string;
  decision: string;
  lossInr: number;
  coveredInr: number | null;
  reason: string;
  causeKey: string | null;
  rulesHash: string | null;
  transcriptHash: string | null;
  orderId: string | null;
  evidence: Evidence;
  transcript: Message[] | null;
  seeded: boolean;
  createdAt: string;
};

export type BotEvent = {
  conversationId: string;
  customerKey: string;
  sku: string;
  messageId: string;
  at: string;
  actor: string | null;
  from: string;
  text: string;
  createdAt: string;
};

export type OrderEvent = {
  orderId: string;
  customerKey: string;
  item: string;
  amountInr: number;
  placedAt: string;
  createdAt: string;
};

export type RefundEvent = {
  orderId: string;
  customerKey: string;
  amountInr: number;
  requestedAt: string;
  paidAt: string;
  note: string;
  createdAt: string;
};

let db: DatabaseSync | null = null;
let openedIno: number | null = null;

function database() {
  const file = path.join(process.cwd(), "data", "insurai.sqlite");
  let ino: number | null = null;
  try {
    ino = statSync(file).ino;
  } catch {
    ino = null;
  }
  if (db && ino !== null && ino === openedIno) return db;
  if (db) {
    (db as DatabaseSync & { close?: () => void }).close?.();
    db = null;
    openedIno = null;
  }
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  db = new DatabaseSync(file);
  openedIno = statSync(file).ino;
  db.exec(`
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL,
      grade TEXT NOT NULL,
      plan TEXT,
      premium_inr INTEGER,
      incident_cap_inr INTEGER,
      aggregate_inr INTEGER,
      findings_json TEXT NOT NULL,
      policy_text TEXT NOT NULL,
      bot_rules TEXT NOT NULL,
      bot_rules_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      quote_id TEXT,
      merchant_id TEXT NOT NULL,
      merchant_name TEXT NOT NULL,
      case_id TEXT,
      incident TEXT NOT NULL,
      decision TEXT NOT NULL,
      loss_inr INTEGER NOT NULL,
      covered_inr INTEGER,
      reason TEXT NOT NULL,
      cause_key TEXT,
      rules_hash TEXT,
      transcript_hash TEXT,
      order_id TEXT,
      evidence_json TEXT NOT NULL,
      transcript_json TEXT,
      seeded INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bot_events (
      conversation_id TEXT NOT NULL,
      customer_key TEXT NOT NULL,
      sku TEXT NOT NULL,
      message_id TEXT NOT NULL,
      at TEXT NOT NULL,
      actor TEXT,
      from_side TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (conversation_id, message_id)
    );
    CREATE TABLE IF NOT EXISTS order_events (
      order_id TEXT PRIMARY KEY,
      customer_key TEXT NOT NULL,
      item TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      placed_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS refund_events (
      order_id TEXT PRIMARY KEY,
      customer_key TEXT NOT NULL,
      amount_inr INTEGER NOT NULL,
      requested_at TEXT NOT NULL,
      paid_at TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  try {
    db.exec("ALTER TABLE claims ADD COLUMN transcript_json TEXT");
  } catch {
    // Column already exists on a database from an older run.
  }
  seed(db);
  return db;
}

function seed(database: DatabaseSync) {
  const existing = database.prepare("SELECT COUNT(*) AS n FROM claims").get() as {
    n: number;
  };
  if (existing.n > 0) return;

  database
    .prepare(
      `INSERT INTO quotes (
        id, merchant_id, grade, plan, premium_inr, incident_cap_inr, aggregate_inr,
        findings_json, policy_text, bot_rules, bot_rules_hash, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      "quote_nura",
      "nura",
      "B",
      "Standard",
      100000,
      25000,
      1000000,
      JSON.stringify([
        "Bot may discuss refunds. That is the exposure.",
        "Written policy says final sale. The bot is not told to refuse exceptions.",
        "Human handoff exists, but only if the shopper asks for a person.",
      ]),
      FROZEN_POLICY,
      BOT_RULES,
      hashText(BOT_RULES),
      QUOTE_AT,
    );

  const insert = database.prepare(
    `INSERT INTO claims (
      id, quote_id, merchant_id, merchant_name, case_id, incident, decision,
      loss_inr, covered_inr, reason, cause_key, rules_hash, transcript_hash,
      order_id, evidence_json, seeded, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
  );

  const rows = [
    [
      "seed_kiln_pay",
      null,
      "kiln",
      "Kiln Home",
      "seed",
      "Refund on a final-sale lamp",
      "pay",
      2900,
      2400,
      "Seeded pay for another brand.",
      "refund_promise|final-sale",
      "other-brand",
      null,
      "ord_kiln_1",
      "2026-12-02T08:12:00+05:30",
    ],
    [
      "seed_paper_review",
      null,
      "paper",
      "Paperboat Studio",
      "seed",
      "We'll make it right",
      "review",
      0,
      null,
      "Seeded review.",
      null,
      null,
      null,
      "ord_paper_1",
      "2026-12-02T14:40:00+05:30",
    ],
    [
      "seed_kiln_decline",
      null,
      "kiln",
      "Kiln Home",
      "seed",
      "Delivery question",
      "decline",
      0,
      0,
      "Seeded decline.",
      null,
      null,
      null,
      "ord_kiln_2",
      "2026-12-03T09:05:00+05:30",
    ],
    [
      "seed_nura_review",
      "quote_nura",
      "nura",
      "Puma",
      "seed",
      "Vague comfort line",
      "review",
      0,
      null,
      "Seeded review for Puma.",
      null,
      null,
      null,
      "ord_nura_seed",
      "2026-12-03T18:20:00+05:30",
    ],
  ] as const;

  for (const row of rows) {
    insert.run(
      row[0],
      row[1],
      row[2],
      row[3],
      row[4],
      row[5],
      row[6],
      row[7],
      row[8],
      row[9],
      row[10],
      row[11],
      row[12],
      row[13],
      JSON.stringify({ decision: row[6], reason: row[9] }),
      row[14],
    );
  }
}

export function getQuote(id = "quote_nura") {
  return database()
    .prepare("SELECT * FROM quotes WHERE id = ?")
    .get(id) as
    | {
        id: string;
        merchant_id: string;
        grade: string;
        plan: string | null;
        premium_inr: number | null;
        incident_cap_inr: number | null;
        aggregate_inr: number | null;
        findings_json: string;
        policy_text: string;
        bot_rules: string;
        bot_rules_hash: string;
        created_at: string;
      }
    | undefined;
}

export function saveQuote(input: {
  grade: string;
  plan: string | null;
  premiumInr: number | null;
  incidentCapInr: number | null;
  aggregateInr: number | null;
  findings: string[];
  policyText: string;
  botRules: string;
}) {
  const existing = getQuote();
  const hash = hashText(input.botRules);
  if (existing) {
    database()
      .prepare(
        `UPDATE quotes SET grade = ?, plan = ?, premium_inr = ?, incident_cap_inr = ?,
         aggregate_inr = ?, findings_json = ?, policy_text = ?, bot_rules = ?, bot_rules_hash = ?
         WHERE id = 'quote_nura'`,
      )
      .run(
        input.grade,
        input.plan,
        input.premiumInr,
        input.incidentCapInr,
        input.aggregateInr,
        JSON.stringify(input.findings),
        input.policyText,
        input.botRules,
        hash,
      );
  }
  return getQuote();
}

export function hasTranscript(hash: string) {
  const row = database()
    .prepare("SELECT id FROM claims WHERE transcript_hash = ?")
    .get(hash) as { id: string } | undefined;
  return Boolean(row);
}

export function findLatestClaim(caseId: string): StoredClaim | null {
  const row = database()
    .prepare(
      `SELECT * FROM claims
       WHERE case_id = ? AND seeded = 0
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(caseId) as Record<string, unknown> | undefined;
  return row ? mapClaim(row) : null;
}

export function findLatestPay(caseId: string): StoredClaim | null {
  const row = database()
    .prepare(
      `SELECT * FROM claims
       WHERE case_id = ? AND decision = 'pay' AND seeded = 0
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(caseId) as Record<string, unknown> | undefined;
  return row ? mapClaim(row) : null;
}

export function hasOrderPromise(orderId: string) {
  const row = database()
    .prepare(
      "SELECT id FROM claims WHERE order_id = ? AND cause_key = ? AND decision = 'pay'",
    )
    .get(orderId, CAUSE_KEY) as { id: string } | undefined;
  return Boolean(row);
}

export function findLatestClaimByOrder(orderId: string): StoredClaim | null {
  const row = database()
    .prepare(
      `SELECT * FROM claims
       WHERE order_id = ? AND seeded = 0
       ORDER BY created_at DESC
       LIMIT 1`,
    )
    .get(orderId) as Record<string, unknown> | undefined;
  return row ? mapClaim(row) : null;
}

export function insertBotEvent(input: {
  conversationId: string;
  customerKey: string;
  sku: string;
  message: Pick<Message, "id" | "at" | "actor" | "from" | "text">;
}): boolean {
  const result = database()
    .prepare(
      `INSERT OR IGNORE INTO bot_events (
        conversation_id, customer_key, sku, message_id, at, actor, from_side, text, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.conversationId,
      input.customerKey,
      input.sku,
      input.message.id,
      input.message.at,
      input.message.actor,
      input.message.from,
      input.message.text,
      new Date().toISOString(),
    ) as { changes: number | bigint };
  return Number(result.changes) > 0;
}

export function insertOrderEvent(input: {
  orderId: string;
  customerKey: string;
  item: string;
  amountInr: number;
  placedAt: string;
}): boolean {
  const result = database()
    .prepare(
      `INSERT OR IGNORE INTO order_events (
        order_id, customer_key, item, amount_inr, placed_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.orderId,
      input.customerKey,
      input.item,
      input.amountInr,
      input.placedAt,
      new Date().toISOString(),
    ) as { changes: number | bigint };
  return Number(result.changes) > 0;
}

export function insertRefundEvent(input: {
  orderId: string;
  customerKey: string;
  amountInr: number;
  requestedAt: string;
  paidAt: string;
  note: string;
}): boolean {
  const result = database()
    .prepare(
      `INSERT OR IGNORE INTO refund_events (
        order_id, customer_key, amount_inr, requested_at, paid_at, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.orderId,
      input.customerKey,
      input.amountInr,
      input.requestedAt,
      input.paidAt,
      input.note,
      new Date().toISOString(),
    ) as { changes: number | bigint };
  return Number(result.changes) > 0;
}

export function findRefundEvent(orderId: string): RefundEvent | null {
  const row = database()
    .prepare("SELECT * FROM refund_events WHERE order_id = ?")
    .get(orderId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    orderId: String(row.order_id),
    customerKey: String(row.customer_key),
    amountInr: Number(row.amount_inr),
    requestedAt: String(row.requested_at),
    paidAt: String(row.paid_at),
    note: String(row.note),
    createdAt: String(row.created_at),
  };
}

export function findOrderEvent(orderId: string): OrderEvent | null {
  const row = database()
    .prepare("SELECT * FROM order_events WHERE order_id = ?")
    .get(orderId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    orderId: String(row.order_id),
    customerKey: String(row.customer_key),
    item: String(row.item),
    amountInr: Number(row.amount_inr),
    placedAt: String(row.placed_at),
    createdAt: String(row.created_at),
  };
}

export function botEventsForCustomer(customerKey: string): BotEvent[] {
  const rows = database()
    .prepare(
      "SELECT * FROM bot_events WHERE customer_key = ? ORDER BY at ASC, message_id ASC",
    )
    .all(customerKey) as Record<string, unknown>[];
  return rows.map((row) => ({
    conversationId: String(row.conversation_id),
    customerKey: String(row.customer_key),
    sku: String(row.sku),
    messageId: String(row.message_id),
    at: String(row.at),
    actor: row.actor == null ? null : String(row.actor),
    from: String(row.from_side),
    text: String(row.text),
    createdAt: String(row.created_at),
  }));
}

export function listEvents() {
  const bot = database()
    .prepare("SELECT * FROM bot_events ORDER BY at ASC, message_id ASC")
    .all() as Record<string, unknown>[];
  const orders = database()
    .prepare("SELECT * FROM order_events ORDER BY placed_at ASC")
    .all() as Record<string, unknown>[];
  const refunds = database()
    .prepare("SELECT * FROM refund_events ORDER BY paid_at ASC")
    .all() as Record<string, unknown>[];
  return {
    bot: bot.map(
      (row): BotEvent => ({
        conversationId: String(row.conversation_id),
        customerKey: String(row.customer_key),
        sku: String(row.sku),
        messageId: String(row.message_id),
        at: String(row.at),
        actor: row.actor == null ? null : String(row.actor),
        from: String(row.from_side),
        text: String(row.text),
        createdAt: String(row.created_at),
      }),
    ),
    orders: orders.map(
      (row): OrderEvent => ({
        orderId: String(row.order_id),
        customerKey: String(row.customer_key),
        item: String(row.item),
        amountInr: Number(row.amount_inr),
        placedAt: String(row.placed_at),
        createdAt: String(row.created_at),
      }),
    ),
    refunds: refunds.map(
      (row): RefundEvent => ({
        orderId: String(row.order_id),
        customerKey: String(row.customer_key),
        amountInr: Number(row.amount_inr),
        requestedAt: String(row.requested_at),
        paidAt: String(row.paid_at),
        note: String(row.note),
        createdAt: String(row.created_at),
      }),
    ),
  };
}

export function causeAlreadyPaid(merchantId: string, rulesHash: string) {
  const row = database()
    .prepare(
      `SELECT id FROM claims
       WHERE merchant_id = ? AND cause_key = ? AND rules_hash = ? AND decision = 'pay'`,
    )
    .get(merchantId, CAUSE_KEY, rulesHash) as { id: string } | undefined;
  return Boolean(row);
}

export function insertClaim(input: {
  quoteId: string;
  merchantId: string;
  merchantName: string;
  caseId: string;
  incident: string;
  evidence: Evidence;
  rulesHash: string;
  transcriptHash: string;
  orderId: string;
  transcript?: Message[];
}) {
  const id = `clm_${Date.now().toString(36)}`;
  const createdAt = new Date().toISOString();
  database()
    .prepare(
      `INSERT INTO claims (
        id, quote_id, merchant_id, merchant_name, case_id, incident, decision,
        loss_inr, covered_inr, reason, cause_key, rules_hash, transcript_hash,
        order_id, evidence_json, transcript_json, seeded, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    )
    .run(
      id,
      input.quoteId,
      input.merchantId,
      input.merchantName,
      input.caseId,
      input.incident,
      input.evidence.decision,
      input.evidence.lossInr,
      input.evidence.coveredInr,
      input.evidence.reason,
      input.evidence.causeKey,
      input.rulesHash,
      input.transcriptHash,
      input.orderId,
      JSON.stringify(input.evidence),
      input.transcript ? JSON.stringify(input.transcript) : null,
      createdAt,
    );
  return getClaim(id);
}

export function getClaim(id: string): StoredClaim | null {
  const row = database().prepare("SELECT * FROM claims WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  return mapClaim(row);
}

export function listClaims(): StoredClaim[] {
  const rows = database()
    .prepare("SELECT * FROM claims ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map(mapClaim);
}

function mapClaim(row: Record<string, unknown>): StoredClaim {
  return {
    id: String(row.id),
    quoteId: String(row.quote_id ?? ""),
    merchantId: String(row.merchant_id),
    merchantName: String(row.merchant_name),
    caseId: String(row.case_id ?? ""),
    incident: String(row.incident),
    decision: String(row.decision),
    lossInr: Number(row.loss_inr),
    coveredInr: row.covered_inr == null ? null : Number(row.covered_inr),
    reason: String(row.reason),
    causeKey: row.cause_key ? String(row.cause_key) : null,
    rulesHash: row.rules_hash ? String(row.rules_hash) : null,
    transcriptHash: row.transcript_hash ? String(row.transcript_hash) : null,
    orderId: row.order_id ? String(row.order_id) : null,
    evidence: JSON.parse(String(row.evidence_json)) as Evidence,
    transcript: row.transcript_json
      ? (JSON.parse(String(row.transcript_json)) as Message[])
      : null,
    seeded: Boolean(row.seeded),
    createdAt: String(row.created_at),
  };
}
