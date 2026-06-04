import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { provisionTenantSchema, toSchemaName } from "../db/tenant.js";
import type { AuthPayload } from "../middleware/auth.js";

const SALT_ROUNDS = 10;

export type SignupInput = {
  orgId: string;
  email: string;
  password: string;
  displayName?: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "7d" });
}

export async function signup(input: SignupInput) {
  const orgId = input.orgId.trim();
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName?.trim() || orgId;
  const schemaName = toSchemaName(orgId);
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingOrg = await client.query(
      "SELECT id FROM organizations WHERE org_id = $1",
      [orgId]
    );
    if (existingOrg.rows.length > 0) {
      throw new Error("ORG_EXISTS");
    }

    const existingEmail = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );
    if (existingEmail.rows.length > 0) {
      throw new Error("EMAIL_EXISTS");
    }

    const orgResult = await client.query(
      `INSERT INTO organizations (org_id, display_name, schema_name)
       VALUES ($1, $2, $3)
       RETURNING id, org_id, schema_name`,
      [orgId, displayName, schemaName]
    );
    const org = orgResult.rows[0];

    await client.query(
      `INSERT INTO users (organization_id, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, email`,
      [org.id, email, passwordHash]
    );
    const user = (
      await client.query(
        "SELECT id, email FROM users WHERE organization_id = $1 AND email = $2",
        [org.id, email]
      )
    ).rows[0];

    await provisionTenantSchema(schemaName, client);
    await client.query("COMMIT");

    const auth: AuthPayload = {
      userId: user.id,
      organizationId: org.id,
      orgId: org.org_id,
      schemaName: org.schema_name,
      email: user.email,
    };

    return { token: signToken(auth), user: auth };
  } catch (err) {
    await client.query("ROLLBACK");
    if ((err as NodeJS.ErrnoException).code === "23505") {
      throw new Error("DUPLICATE");
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function login(input: LoginInput) {
  const email = input.email.trim().toLowerCase();

  const result = await pool.query(
    `SELECT u.id AS user_id, u.email, u.password_hash,
            o.id AS organization_id, o.org_id, o.schema_name
     FROM users u
     JOIN organizations o ON o.id = u.organization_id
     WHERE u.email = $1`,
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const row = result.rows[0];
  const valid = await bcrypt.compare(input.password, row.password_hash);
  if (!valid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const auth: AuthPayload = {
    userId: row.user_id,
    organizationId: row.organization_id,
    orgId: row.org_id,
    schemaName: row.schema_name,
    email: row.email,
  };

  return { token: signToken(auth), user: auth };
}
