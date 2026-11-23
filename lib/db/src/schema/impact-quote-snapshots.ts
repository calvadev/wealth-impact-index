import {
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const impactQuoteSnapshotsTable = pgTable(
  "impact_quote_snapshots",
  {
    id: serial("id").primaryKey(),
    leaderId: text("leader_id").notNull(),
    ticker: text("ticker").notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    quoteAsOf: timestamp("quote_as_of", { withTimezone: true }),
    marketCapUsdBn: doublePrecision("market_cap_usd_bn").notNull(),
    dailyChangePct: doublePrecision("daily_change_pct").notNull(),
    rank: integer("rank").notNull(),
    quoteCurrencyCode: text("quote_currency_code").notNull(),
    fxRateLocalPerUsd: doublePrecision("fx_rate_local_per_usd"),
  },
  (table) => [
    uniqueIndex("impact_quote_snapshots_captured_leader_uidx").on(
      table.capturedAt,
      table.leaderId,
    ),
    index("impact_quote_snapshots_leader_captured_idx").on(
      table.leaderId,
      table.capturedAt,
    ),
  ],
);

export type ImpactQuoteSnapshot = typeof impactQuoteSnapshotsTable.$inferSelect;
export type NewImpactQuoteSnapshot = typeof impactQuoteSnapshotsTable.$inferInsert;
