import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type pg from "pg";
import { pool } from "./pool.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tenantSql = fs.readFileSync(
  path.join(__dirname, "tenant-schema.sql"),
  "utf8"
);

/** Sanitize organization id into a safe PostgreSQL schema name */
export function toSchemaName(orgId: string): string {
  const slug = orgId
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  if (!slug || slug.length < 2) {
    throw new Error("Organization ID must contain at least 2 alphanumeric characters");
  }

  return `tenant_${slug}`;
}

function tenantDdl(schemaName: string): string {
  return tenantSql.replace(/\bemployees\b/g, `"${schemaName}".employees`);
}

/** Create client DB = dedicated PostgreSQL schema + employees table */
export async function provisionTenantSchema(
  schemaName: string,
  existingClient?: pg.PoolClient
): Promise<void> {
  const client = existingClient ?? (await pool.connect());
  const ownsClient = !existingClient;
  try {
    if (ownsClient) await client.query("BEGIN");
    await client.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
    const statements = tenantDdl(schemaName)
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await client.query(statement);
    }
    if (ownsClient) await client.query("COMMIT");
  } catch (err) {
    if (ownsClient) await client.query("ROLLBACK");
    throw err;
  } finally {
    if (ownsClient) client.release();
  }
}

export async function dropTenantSchema(schemaName: string): Promise<void> {
  await pool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
}
