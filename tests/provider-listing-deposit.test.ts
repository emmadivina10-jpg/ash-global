import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const migrationPath =
  "supabase/migrations/20261205000000_remove_provider_listing_deposit_gate.sql";
const studioPath = "src/routes/_authenticated/studio.tsx";

describe("provider listing access is not conditioned on provider payment", () => {
  it("backfills named storefronts as live on commission billing without rewriting payment history", async () => {
    const migration = await readFile(migrationPath, "utf8");

    expect(migration).toMatch(/UPDATE\s+public\.provider_profiles/i);
    expect(migration).toMatch(/billing_mode\s*=\s*'COMMISSION'/i);
    expect(migration).toMatch(/is_live\s*=\s*coalesce\(nullif\(btrim\(provider\.business_name\)/i);
    expect(migration).toMatch(/billing_mode\s+IS\s+DISTINCT\s+FROM\s+'COMMISSION'/i);

    // Listing access changes only provider profile state. Subscription rows,
    // payment ledger entries, and all other marketplace transactions stay intact.
    expect(migration).not.toMatch(/\b(DELETE|TRUNCATE)\s+FROM\b/i);
    expect(migration).not.toMatch(/\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+public\.(provider_subscriptions|transactions|payment_transactions|bookings)\b/i);
  });

  it("keeps storefront creation and publication independent of payment verification", async () => {
    const studio = await readFile(studioPath, "utf8");

    expect(studio).toContain("const live = Boolean(studio?.is_live)");
    expect(studio).toContain(".upsert(payload, { onConflict: \"user_id\" })");
    expect(studio).toContain(".update({ is_live: true })");
    expect(studio).not.toMatch(/startProviderSubscription|verifyProviderSubscription|provider_subscriptions/);
  });
});
