# Multi-Tenant HR & Shop

Full-stack **multi-tenant** application on **Neon PostgreSQL**: organization signup, isolated **client database per org**, HR (employees, team), **e-commerce** (products, shop, orders), **dummy payments**, and a **public product catalog** URL per organization.

**Version:** 1.0.0  
**Stack:** Node.js · Express · TypeScript · React · Vite · PostgreSQL (Neon)

---

## What This Project Does

| Module | Who | Description |
|--------|-----|-------------|
| **Auth** | Everyone | Sign up, log in with **Organization ID + email + password** |
| **Master DB** | System | `master_db` — organizations, users, client DB registry |
| **Client DB** | Per org | `client_<org>` — employees, products, orders (isolated) |
| **HR** | Superadmin / User | Employees CRUD (superadmin), team view (read-only user) |
| **Products** | Superadmin | Manage catalog, images, sample data |
| **Shop** | All users | Browse, cart, **dummy payment**, place orders |
| **Orders** | User / Superadmin | Users: my orders + complete when shipped; superadmin: step tracking |
| **Public catalog** | Anonymous | `/[orgId]/products` — sample products, **Buy** → login → checkout |

---

## Architecture

```text
Neon PostgreSQL
├── neondb (admin connection)     → CREATE DATABASE for new orgs
├── master_db                       → master_organizations, master_users, master_client_db
└── client_<org_slug> (per org)     → employees, products, orders, order_items, order_steps
```

### Signup flow

1. Insert organization + superadmin user + pending client DB record in **master_db**
2. `CREATE DATABASE client_<org>`
3. Run client schema (employees, products, orders, payments)
4. Mark client DB **active**
5. Return JWT with `orgId`, `clientDatabase`, `role`

### Roles

| Role | Access |
|------|--------|
| **superadmin** | Employees CRUD, org users, products CRUD, all orders + status steps |
| **user** | Team (read-only), shop, own orders, mark complete when `shipped` |

### Order status flow

`placed` → `confirmed` → `processing` → `shipped` → **completed** (user marks received)

---

## URLs (local dev)

| Page | URL |
|------|-----|
| App home | http://localhost:5173/ |
| Sign up | http://localhost:5173/signup |
| Log in | http://localhost:5173/login |
| Shop | http://localhost:5173/shop |
| My orders | http://localhost:5173/my-orders |
| Products (superadmin) | http://localhost:5173/products |
| Orders (superadmin) | http://localhost:5173/orders |
| **Public catalog** | http://localhost:5173/[PropExcel123]/products |

> Public URLs use brackets: `/[your-org-id]/products`. Plain `/PropExcel123/products` redirects to the bracketed form.

### Demo / PropExcel (after seed)

| Field | Value |
|-------|--------|
| Organization ID | `PropExcel123` |
| Email | `propexcel@gmail.com` |
| Password | `propexcel` |

```powershell
npm run db:propexcel
```

---

## Project structure

```text
multi-tenant-hr/
├── README.md
├── package.json              # install:all, dev, db:init, db:propexcel
├── start-dev.ps1             # Start backend + frontend (Windows)
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── index.ts
│       ├── config.ts
│       ├── db/
│       │   ├── pool.ts           # adminPool, masterPool, getClientPool
│       │   ├── master-schema.sql
│       │   ├── tenant-schema.sql # client tables
│       │   └── tenant.ts
│       ├── middleware/
│       │   ├── auth.ts
│       │   └── ensure-client.ts
│       ├── routes/
│       │   ├── auth.routes.ts
│       │   ├── org.routes.ts
│       │   ├── employee.routes.ts
│       │   ├── product.routes.ts
│       │   ├── order.routes.ts
│       │   └── public.routes.ts   # GET /api/public/:orgId/products
│       ├── services/
│       │   ├── auth.service.ts
│       │   ├── employee.service.ts
│       │   ├── product.service.ts
│       │   ├── order.service.ts
│       │   └── payment.service.ts  # dummy card / org wallet
│       ├── data/
│       │   └── sample-products.ts
│       └── scripts/
│           ├── init-master.ts
│           ├── seed-demo-tenant.ts
│           ├── seed-propexcel.ts
│           └── migrate-propexcel-org-id.ts
└── frontend/
    ├── package.json
    ├── vite.config.ts          # proxy /api → :4000
    └── src/
        ├── App.tsx
        ├── api.ts
        ├── lib/orgUrl.ts       # [orgId] URL helpers
        ├── context/AuthContext.tsx
        ├── components/
        │   ├── AppLayout.tsx
        │   ├── ProductImage.tsx
        │   └── PublicProductsRoute.tsx
        └── pages/
            ├── SignupPage.tsx      # confirm password
            ├── LoginPage.tsx       # organization ID required
            ├── HomePage.tsx
            ├── ShopPage.tsx
            ├── MyOrdersPage.tsx
            ├── ProductsPage.tsx
            ├── OrdersManagePage.tsx
            ├── PublicProductsPage.tsx
            ├── EmployeesPage.tsx
            ├── TeamPage.tsx
            └── OrganizationUsersPage.tsx
```

---

## Environment variables

Copy `backend/.env.example` → `backend/.env`:

```env
DATABASE_URL=postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require
MASTER_DB_NAME=master_db
JWT_SECRET=your-long-random-secret
PORT=4000
CORS_ORIGIN=http://localhost:5173
```

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Neon connection (used to create `master_db` and `client_*` databases) |
| `MASTER_DB_NAME` | Master registry database (default `master_db`) |
| `JWT_SECRET` | Signs login tokens |
| `PORT` | API port (default `4000`) |
| `CORS_ORIGIN` | Frontend origin |

---

## Quick start

### Prerequisites

- **Node.js 20+**
- **Neon** PostgreSQL project ([neon.tech](https://neon.tech))

### Install

```powershell
cd multi-tenant-hr
npm run install:all
```

### Configure backend

```powershell
cd backend
copy .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
npm run db:init
```

### Run (both servers)

From project root:

```powershell
npm.cmd run start
```

Or:

```powershell
.\start-dev.ps1
```

- **API:** http://localhost:4000  
- **App:** http://localhost:5173  

### PowerShell execution policy

If `npm` is blocked:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
# or use: npm.cmd run start
```

---

## NPM scripts

### Root

| Script | Description |
|--------|-------------|
| `install:all` | Install root, backend, frontend dependencies |
| `dev` | Run backend + frontend together |
| `start` | `db:init` + dev servers (via `start-dev.ps1`) |
| `db:init` | Create `master_db` and master tables |
| `db:demo` | Seed demo org (`demo` / `admin@demo.local` / `demo1234`) |
| `db:propexcel` | Seed / migrate PropExcel + sample products |
| `db:migrate-propexcel-org` | Migrate org id `propexcel` → `PropExcel123` |

### Backend

| Script | Description |
|--------|-------------|
| `dev` | API with hot reload |
| `db:init` | Initialize master database |
| `build` / `start` | Production build / run |

### Frontend

| Script | Description |
|--------|-------------|
| `dev` | Vite on port 5173 |
| `build` | Production build |

---

## API overview

Base: `http://localhost:4000`

### Auth

| Method | Path | Body |
|--------|------|------|
| POST | `/api/auth/signup` | `{ orgId, email, password, displayName? }` |
| POST | `/api/auth/login` | `{ orgId, email, password }` |
| GET | `/api/auth/users` | Superadmin — list org users |
| POST | `/api/auth/users` | Superadmin — create user |
| DELETE | `/api/auth/users/:id` | Superadmin — delete user |

### Public (no auth)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/public/[orgId]/products` | Active products + auto sample seed if empty |

### Products (auth + client DB)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/products` | Shop catalog; seeds if empty |
| POST | `/api/products` | Superadmin |
| PUT/DELETE | `/api/products/:id` | Superadmin |
| POST | `/api/products/seed-sample` | Superadmin — 8 sample products |

### Orders (auth)

| Method | Path | Notes |
|--------|------|-------|
| GET | `/api/orders` | User: own orders; superadmin: all |
| POST | `/api/orders` | Place order + `payment` object |
| PATCH | `/api/orders/:id/status` | Superadmin — advance steps |
| POST | `/api/orders/:id/complete` | User — when status is `shipped` |

### Dummy payment (checkout body)

```json
{
  "items": [{ "productId": "uuid", "quantity": 1 }],
  "payment": {
    "method": "card",
    "cardNumber": "4242 4242 4242 4242",
    "cardName": "Test User",
    "expiry": "12/28",
    "cvv": "123"
  }
}
```

Or `"method": "org_wallet"` (no card fields).

### Employees

| Method | Path | Auth |
|--------|------|------|
| GET/POST/PUT/DELETE | `/api/employees` | Superadmin for writes |

---

## Public catalog & buy flow

1. Open `http://localhost:5173/[PropExcel123]/products` (no login).
2. View sample products (same data as superadmin **Products** when active).
3. Click **Buy** → login with org `PropExcel123` → **Shop** opens with cart + dummy payment.
4. Place order → track under **My orders**.

---

## Distribution (ZIP)

A portable archive is saved to your **Documents** folder:

**`C:\Users\hp 745 g6\Documents\multi-tenant-hr.zip`**

The ZIP excludes `node_modules`, `.env`, `dist`, and `.vite` (you must run `npm run install:all` after extract).

### After extracting the ZIP

1. Install [Node.js 20+](https://nodejs.org/)
2. `cd multi-tenant-hr`
3. `npm run install:all`
4. `cd backend` → copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`
5. `npm run db:init` (from root or backend)
6. `npm run db:propexcel` (optional demo catalog)
7. `npm.cmd run start` from project root
8. Open http://localhost:5173 and http://localhost:5173/[PropExcel123]/products

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Browser **connection refused** on :5173 | Start frontend: `npm run dev --prefix frontend` or `npm run start` |
| Signup / API errors | Check `DATABASE_URL`, run `npm run db:init` |
| `npm.ps1` blocked (Windows) | `Set-ExecutionPolicy RemoteSigned` or use `npm.cmd` |
| Port 4000 / 5173 in use | Stop old processes or change `PORT` / Vite port |
| Public page empty | Run `npm run db:propexcel`; ensure org ID in URL matches login |
| Login fails | Use exact Organization ID (e.g. `PropExcel123`) |

---

## Feature checklist

- [x] Master database (`master_db`) + per-org client databases
- [x] Signup with Organization ID, email, password (+ confirm password on UI)
- [x] Login with Organization ID + email + password
- [x] JWT multi-tenant isolation
- [x] Employees CRUD (superadmin) + team view (user)
- [x] Organization users (superadmin)
- [x] Products with images + sample seed
- [x] Shop, cart, dummy payment, orders
- [x] Order step tracking (superadmin) + user completion
- [x] Public catalog `/[orgId]/products` with Buy → login → checkout
- [x] PropExcel demo seed (`db:propexcel`)
- [x] Windows start script + full README

---

## License

Private project — use and modify for your organization.
