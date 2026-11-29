import { neon } from "@neondatabase/serverless";
import postgres from "postgres";
import type { OrderRecord, OrderStatus } from "./order";
import type { QuoteRecord, QuoteStatus } from "./quote";
import type { ContactMessage, MessageStatus } from "./contact";
import type { QuoteLine } from "./estimate";

/**
 * Persistence layer. Uses Neon Postgres when DATABASE_URL is set (production on Vercel),
 * otherwise an in-memory store (local development and tests).
 */
export interface Store {
  kind: "postgres" | "memory";
  saveQuote(quote: QuoteRecord): Promise<void>;
  listQuotes(): Promise<QuoteRecord[]>;
  findQuote(reference: string): Promise<QuoteRecord | undefined>;
  updateQuote(
    reference: string,
    patch: { status?: QuoteStatus; quotedCents?: number | null; adminNote?: string; quoteLines?: QuoteLine[] },
  ): Promise<QuoteRecord | undefined>;
  saveOrder(order: OrderRecord): Promise<void>;
  listOrders(): Promise<OrderRecord[]>;
  findOrder(reference: string): Promise<OrderRecord | undefined>;
  updateOrderStatus(reference: string, status: OrderStatus): Promise<OrderRecord | undefined>;
  saveMessage(message: ContactMessage): Promise<void>;
  listMessages(): Promise<ContactMessage[]>;
  updateMessageStatus(reference: string, status: MessageStatus): Promise<ContactMessage | undefined>;
}

export function createMemoryStore(): Store {
  const quotes = new Map<string, QuoteRecord>();
  const orders = new Map<string, OrderRecord>();
  const messages = new Map<string, ContactMessage>();
  const newestFirst = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);
  return {
    kind: "memory",
    async saveQuote(quote) {
      quotes.set(quote.reference, structuredClone(quote));
    },
    async listQuotes() {
      return [...quotes.values()].map((q) => structuredClone(q)).sort(newestFirst);
    },
    async findQuote(reference) {
      const quote = quotes.get(reference);
      return quote && structuredClone(quote);
    },
    async updateQuote(reference, patch) {
      const quote = quotes.get(reference);
      if (!quote) return undefined;
      if (patch.status) quote.status = patch.status;
      if (patch.quotedCents !== undefined) quote.quotedCents = patch.quotedCents ?? undefined;
      if (patch.adminNote !== undefined) quote.adminNote = patch.adminNote;
      if (patch.quoteLines !== undefined) quote.quoteLines = patch.quoteLines;
      return structuredClone(quote);
    },
    async saveOrder(order) {
      orders.set(order.reference, structuredClone(order));
    },
    async listOrders() {
      return [...orders.values()].map((o) => structuredClone(o)).sort(newestFirst);
    },
    async findOrder(reference) {
      const order = orders.get(reference);
      return order && structuredClone(order);
    },
    async updateOrderStatus(reference, status) {
      const order = orders.get(reference);
      if (!order) return undefined;
      order.status = status;
      return structuredClone(order);
    },
    async saveMessage(message) {
      messages.set(message.reference, structuredClone(message));
    },
    async listMessages() {
      return [...messages.values()].map((m) => structuredClone(m)).sort(newestFirst);
    },
    async updateMessageStatus(reference, status) {
      const message = messages.get(reference);
      if (!message) return undefined;
      message.status = status;
      return structuredClone(message);
    },
  };
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS quotes (
     reference text PRIMARY KEY,
     created_at timestamptz NOT NULL DEFAULT now(),
     status text NOT NULL,
     email text NOT NULL,
     event_date date NOT NULL,
     data jsonb NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS quotes_status_idx ON quotes (status)`,
  `CREATE TABLE IF NOT EXISTS orders (
     reference text PRIMARY KEY,
     created_at timestamptz NOT NULL DEFAULT now(),
     status text NOT NULL,
     email text NOT NULL,
     delivery_date date NOT NULL,
     total_cents integer NOT NULL CHECK (total_cents >= 0),
     data jsonb NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status)`,
  `CREATE TABLE IF NOT EXISTS messages (
     reference text PRIMARY KEY,
     created_at timestamptz NOT NULL DEFAULT now(),
     status text NOT NULL,
     email text NOT NULL,
     data jsonb NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS messages_status_idx ON messages (status)`,
];

type Rows = Record<string, unknown>[];
type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Rows>;

/**
 * Neon (production on Vercel) is reached over HTTP with @neondatabase/serverless; any other
 * PostgreSQL (e.g. the "db" service of docker-compose) with the regular TCP driver postgres.js.
 */
function createDriver(url: string): { sql: SqlTag; exec: (statement: string) => Promise<unknown> } {
  if (/\.neon\.tech|\.neon\.build/.test(url)) {
    const client = neon(url);
    // Same behaviour as before for production: objects are sent as JSON text (cast by ::jsonb).
    const toParam = (v: unknown) => (v !== null && typeof v === "object" && !(v instanceof Date) ? JSON.stringify(v) : v);
    return {
      sql: ((strings: TemplateStringsArray, ...values: unknown[]) =>
        client(strings, ...values.map(toParam)) as unknown as Promise<Rows>) as SqlTag,
      exec: (statement) => client.query(statement),
    };
  }
  const client = postgres(url, { max: 5, idle_timeout: 20, onnotice: () => {} });
  return {
    sql: ((strings: TemplateStringsArray, ...values: unknown[]) =>
      client(strings, ...(values as never[])) as unknown as Promise<Rows>) as SqlTag,
    exec: (statement) => client.unsafe(statement),
  };
}

/** jsonb comes back as an object; older rows may hold a JSON string — accept both. */
function parseRow<T>(data: unknown): T {
  return (typeof data === "string" ? JSON.parse(data) : data) as T;
}

function createPostgresStore(url: string): Store {
  const { sql, exec } = createDriver(url);
  let ready: Promise<void> | undefined;
  // Idempotent schema creation (CREATE ... IF NOT EXISTS), run once per server instance.
  const ensureSchema = () =>
    (ready ??= (async () => {
      for (const statement of SCHEMA) await exec(statement);
    })().catch((error) => {
      ready = undefined;
      throw error;
    }));

  return {
    kind: "postgres",
    async saveQuote(q) {
      await ensureSchema();
      await sql`INSERT INTO quotes (reference, created_at, status, email, event_date, data)
                VALUES (${q.reference}, ${q.createdAt}, ${q.status}, ${q.contact.email}, ${q.eventDate}, ${q}::jsonb)`;
    },
    async listQuotes() {
      await ensureSchema();
      const rows = await sql`SELECT data FROM quotes ORDER BY created_at DESC LIMIT 500`;
      return rows.map((r) => parseRow<QuoteRecord>(r.data));
    },
    async findQuote(reference) {
      await ensureSchema();
      const rows = await sql`SELECT data FROM quotes WHERE reference = ${reference}`;
      return rows.length ? (parseRow<QuoteRecord>(rows[0].data)) : undefined;
    },
    async updateQuote(reference, patch) {
      await ensureSchema();
      const rows = await sql`SELECT data FROM quotes WHERE reference = ${reference}`;
      if (!rows.length) return undefined;
      const quote = parseRow<QuoteRecord>(rows[0].data);
      if (patch.status) quote.status = patch.status;
      if (patch.quotedCents !== undefined) quote.quotedCents = patch.quotedCents ?? undefined;
      if (patch.adminNote !== undefined) quote.adminNote = patch.adminNote;
      if (patch.quoteLines !== undefined) quote.quoteLines = patch.quoteLines;
      await sql`UPDATE quotes SET status = ${quote.status}, data = ${quote}::jsonb WHERE reference = ${reference}`;
      return quote;
    },
    async saveOrder(o) {
      await ensureSchema();
      await sql`INSERT INTO orders (reference, created_at, status, email, delivery_date, total_cents, data)
                VALUES (${o.reference}, ${o.createdAt}, ${o.status}, ${o.customer.email}, ${o.date}, ${o.totals.totalCents}, ${o}::jsonb)`;
    },
    async listOrders() {
      await ensureSchema();
      const rows = await sql`SELECT data FROM orders ORDER BY created_at DESC LIMIT 500`;
      return rows.map((r) => parseRow<OrderRecord>(r.data));
    },
    async findOrder(reference) {
      await ensureSchema();
      const rows = await sql`SELECT data FROM orders WHERE reference = ${reference}`;
      return rows.length ? (parseRow<OrderRecord>(rows[0].data)) : undefined;
    },
    async updateOrderStatus(reference, status) {
      await ensureSchema();
      const rows = await sql`SELECT data FROM orders WHERE reference = ${reference}`;
      if (!rows.length) return undefined;
      const order = { ...(parseRow<OrderRecord>(rows[0].data)), status };
      await sql`UPDATE orders SET status = ${status}, data = ${order}::jsonb WHERE reference = ${reference}`;
      return order;
    },
    async saveMessage(m) {
      await ensureSchema();
      await sql`INSERT INTO messages (reference, created_at, status, email, data)
                VALUES (${m.reference}, ${m.createdAt}, ${m.status}, ${m.email}, ${m}::jsonb)`;
    },
    async listMessages() {
      await ensureSchema();
      const rows = await sql`SELECT data FROM messages ORDER BY created_at DESC LIMIT 500`;
      return rows.map((r) => parseRow<ContactMessage>(r.data));
    },
    async updateMessageStatus(reference, status) {
      await ensureSchema();
      const rows = await sql`SELECT data FROM messages WHERE reference = ${reference}`;
      if (!rows.length) return undefined;
      const message = { ...(parseRow<ContactMessage>(rows[0].data)), status };
      await sql`UPDATE messages SET status = ${status}, data = ${message}::jsonb WHERE reference = ${reference}`;
      return message;
    },
  };
}

const globalStore = globalThis as unknown as { __kematchStore?: Store };

export function getStore(): Store {
  if (!globalStore.__kematchStore) {
    // DATABASE_URL first; STORAGE_URL / POSTGRES_URL are the names Vercel's Neon integration may create.
    const url = process.env.DATABASE_URL || process.env.STORAGE_URL || process.env.POSTGRES_URL;
    globalStore.__kematchStore = url ? createPostgresStore(url) : createMemoryStore();
  }
  return globalStore.__kematchStore;
}

/** Test helper: replace the store. */
export function setStore(store: Store): void {
  globalStore.__kematchStore = store;
}
