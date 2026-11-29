import { describe, expect, it } from "vite-plus/test";

import { jobRuns } from "../../db/src/schema.ts";

import { makeTestD1, makeTestDb, TEST_MIGRATIONS_DIR } from "./index.ts";

// Fixture tables with a real FK for the foreign_keys pragma tests —
// the migrated schema itself declares no foreign keys.
const FK_DDL = `
CREATE TABLE fk_parents (id INTEGER PRIMARY KEY);
CREATE TABLE fk_children (id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES fk_parents(id));
`;

describe("makeTestD1", () => {
  it("applies the real migrations", async () => {
    const d1 = makeTestD1();
    const tables = await d1
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all<{ name: string }>();
    const names = tables.results.map((t) => t.name);
    // The infra-owned tables aggregated into @physal/db/schema.
    expect(names).toEqual(
      expect.arrayContaining(["__ktb_migrations", "job_runs", "outbox", "scheduled_jobs"]),
    );
    // Every migration file was applied and tracked.
    const applied = await d1.prepare("SELECT count(*) AS c FROM __ktb_migrations").first<{
      c: number;
    }>();
    expect(applied?.c).toBeGreaterThan(0);
  });

  it("execs extra fixture SQL after migrating", async () => {
    const d1 = makeTestD1(
      "INSERT INTO job_runs (id, kind, created_at, updated_at) VALUES ('j1', 'test.ping', 0, 0);",
    );
    const row = await d1.prepare("SELECT kind FROM job_runs WHERE id = 'j1'").first<{
      kind: string;
    }>();
    expect(row?.kind).toBe("test.ping");
  });

  it("leaves foreign keys OFF by default (makeD1 parity)", async () => {
    const d1 = makeTestD1(FK_DDL);
    // fk_children.parent_id REFERENCES fk_parents(id) — an orphan
    // insert succeeds while enforcement is off.
    await d1.prepare("INSERT INTO fk_children (id, parent_id) VALUES (1, 999)").run();
    const row = await d1.prepare("SELECT parent_id FROM fk_children WHERE id = 1").first<{
      parent_id: number;
    }>();
    expect(row?.parent_id).toBe(999);
  });

  it("enforces foreign keys when foreignKeys: true", async () => {
    const d1 = makeTestD1(FK_DDL, { foreignKeys: true });
    await expect(
      d1.prepare("INSERT INTO fk_children (id, parent_id) VALUES (1, 999)").run(),
    ).rejects.toThrow(/FOREIGN KEY/i);
  });
});

describe("makeTestDb", () => {
  it("returns a working drizzle client over the migrated schema", async () => {
    const { db, d1, close } = makeTestDb(
      "INSERT INTO job_runs (id, kind, created_at, updated_at) VALUES ('j1', 'test.ping', 0, 0);",
    );
    const rows = await db.select({ kind: jobRuns.kind }).from(jobRuns);
    expect(rows).toEqual([{ kind: "test.ping" }]);
    // The raw handle sees the same data.
    const raw = await d1.prepare("SELECT count(*) AS c FROM job_runs").first<{ c: number }>();
    expect(raw?.c).toBe(1);
    close();
  });
});

describe("TEST_MIGRATIONS_DIR", () => {
  it("points at the drizzle migrations directory", () => {
    expect(TEST_MIGRATIONS_DIR).toMatch(/packages\/db\/drizzle\/?$/);
  });
});
