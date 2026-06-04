# Database architecture (Neon Postgres)

## Master database (`public` schema)

Stores tenant registry and authentication:

| Table | Purpose |
|-------|---------|
| `organizations` | Organization ID, display name, link to client schema |
| `users` | Email + password hash per organization |

SQL: `backend/src/db/master-schema.sql`

## Client database (per tenant)

On signup, the API automatically runs:

1. `CREATE SCHEMA tenant_<org_id>`
2. Creates `employees` table inside that schema

Each organization gets an isolated **client DB** implemented as a dedicated PostgreSQL schema on the same Neon database (standard pattern for Neon serverless multi-tenancy).

SQL: `backend/src/db/tenant-schema.sql`

## Initialize master tables

```bash
cd backend
cp .env.example .env
# Set DATABASE_URL from Neon console
npm run db:init
```
