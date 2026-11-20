
<div align="center">
  <img src="assets/imagelogo-suplain.png" alt="Suplain Logo" width="180" />

  <h1>Suplain Backend</h1>

  <p>
    RESTful API for Suplain — A Raw Material Procurement Platform
  </p>

  <p>
    <img src="https://img.shields.io/badge/Node.js-6DA55E?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
    <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Zod-444444?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
    <img src="https://img.shields.io/badge/JWT-007ACC?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT" />
    <img src="https://img.shields.io/badge/bcrypt-FF5722?style=for-the-badge&logo=bcrypt&logoColor=white" alt="bcrypt" />
    <img src="https://img.shields.io/badge/Multer-E53935?style=for-the-badge&logo=files&logoColor=white" alt="Multer" />
    <img src="https://img.shields.io/badge/Cloudinary-287DFA?style=for-the-badge&logo=cloudinary&logoColor=white" alt="Cloudinary" />
    <img src="https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white" alt="npm" />
    <img src="https://img.shields.io/badge/Docker-0db7ed?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
    <img src="https://img.shields.io/badge/REST%20API-007ACC?style=for-the-badge&logo=fastapi&logoColor=white" alt="REST API" />
  </p>

  <p>
    <strong>Project:</strong> Suplain API - Raw Material Procurement Platform
    <br />
    <strong>Runtime:</strong> Node.js + Express.js 5 + TypeScript
    <br />
    <strong>Database:</strong> PostgreSQL
    <br />
    <strong>Documentation:</strong> English
  </p>
</div>

---


## 1. Overview

The Suplain backend is a REST API for a digital platform connecting SME owners with raw material suppliers. Owners browse product catalogs, create purchase orders, and track fulfillment. Suppliers manage business profiles, product catalogs, stock levels, and incoming orders.

**Architecture:** Layered monolith with feature-organized modules (routes -> controllers -> validations -> services -> PostgreSQL). No microservices, no ORM, no repository layer - services call `pool.query` directly.

**Key characteristics:**
- Stateless JWT authentication (access token only, no refresh tokens in MVP)
- Zod validation on all request bodies
- Parameterized SQL queries (no SQL injection risk)
- Cloudinary for image storage
- In-memory rate limiting per route
- Soft deletion for all core entities

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Runtime | Node.js | 20+ |
| Language | TypeScript | 6.x |
| Framework | Express.js | 5.x |
| Database | PostgreSQL | 14+ |
| DB Driver | pg (node-postgres) | 8.x |
| Validation | Zod | 4.x |
| Auth | jsonwebtoken | 9.x |
| Password Hashing | bcrypt | 6.x |
| File Upload | multer | 2.x |
| Image Storage | Cloudinary | 2.x |
| Rate Limiting | express-rate-limit | 8.x |
| Migrations | node-pg-migrate | 9.x |
| Dev Runner | tsx | 4.x |

---

## 3. Project Structure

```
suplain_api/
├── src/
│   ├── index.ts                  # Express app entry point, middleware setup
│   ├── config/
│   │   ├── db.ts                 # PostgreSQL pool
│   │   └── env.ts                # Environment variable parsing
│   ├── middleware/
│   │   ├── auth.ts               # JWT verification, role authorization
│   │   ├── rate-limit.ts         # express-rate-limit configuration
│   │   ├── upload.ts             # Multer file upload
│   │   └── settings/
│   │       ├── error.middleware.ts
│   │       └── not-found.middleware.ts
│   ├── routes/
│   │   ├── _index.routes.ts      # Route registration hub
│   │   ├── auth.routes.ts
│   │   ├── profile.routes.ts
│   │   ├── business-profiles.routes.ts
│   │   ├── business-information.routes.ts
│   │   ├── categories.routes.ts
│   │   ├── product-units.routes.ts
│   │   ├── products.routes.ts
│   │   ├── orders.routes.ts
│   │   ├── order-items.routes.ts
│   │   ├── order-status.routes.ts
│   │   └── stock-movements.routes.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── profile.controller.ts
│   │   ├── business-profiles.controller.ts
│   │   ├── business-information.controller.ts
│   │   ├── categories.controller.ts
│   │   ├── product-units.controller.ts
│   │   ├── products.controller.ts
│   │   ├── orders.controller.ts
│   │   ├── order-items.controller.ts
│   │   ├── order-status.controller.ts
│   │   └── stock-movements.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── profile.service.ts
│   │   ├── business-profiles.service.ts
│   │   ├── business-information.service.ts
│   │   ├── categories.service.ts
│   │   ├── product-units.service.ts
│   │   ├── products.service.ts
│   │   ├── order.service.ts
│   │   ├── order-items.service.ts
│   │   ├── order-status.service.ts
│   │   └── stock-movements.service.ts
│   ├── validations/
│   │   ├── auth.validation.ts
│   │   ├── profile.validation.ts
│   │   ├── business-profile.validation.ts
│   │   ├── business-information.validation.ts
│   │   ├── categories.validation.ts
│   │   ├── product-unit.validation.ts
│   │   ├── product.validation.ts
│   │   ├── order.validation.ts
│   │   ├── order-item.validation.ts
│   │   ├── order-status.validation.ts
│   │   └── stock-movement.validation.ts
│   ├── types/
│   │   ├── express.d.ts          # req.user typing
│   │   └── role.types.ts         # UserRole type
│   └── utils/
│       ├── cloudinary-upload.js  # Cloudinary upload helper
│       ├── jwt.ts                # JWT token generation
│       ├── password.ts           # bcrypt hash/compare
│       └── response.ts           # sendSuccess/sendError
├── migrations/
│   ├── 901_create_users.up.sql
│   ├── 901_create_users.down.sql
│   ├── 1002_create_business_profiles.up.sql
│   ├── 1002_create_business_profiles.down.sql
│   ├── 1003_create_business_information.up.sql
│   ├── 1003_create_business_information.down.sql
│   ├── 1004_create_categories.up.sql
│   ├── 1004_create_categories.down.sql
│   ├── 1005_create_products.up.sql
│   ├── 1005_create_products.down.sql
│   ├── 1006_create_product_units.up.sql
│   ├── 1006_create_product_units.down.sql
│   ├── 1007_create_orders.up.sql
│   ├── 1007_create_orders.down.sql
│   ├── 1008_create_order_items.up.sql
│   ├── 1008_create_order_items.down.sql
│   ├── 1009_create_order_status_histories.up.sql
│   ├── 1009_create_order_status_histories.down.sql
│   ├── 1010_create_product_stock_movements.up.sql
│   ├── 1010_create_product_stock_movements.down.sql
│   ├── 1011_create_notifications.up.sql
│   └── 1011_create_notifications.down.sql
├── scripts/
│   └── migrate.ts                # Migration runner
├── docs/
│   ├── BRAND.md                  # Brand guidelines
│   ├── API.md                    # API documentation
│   ├── DATABASE.md               # Database documentation
│   ├── DOCUMENT.md               # Architecture blueprint
│   ├── api-docs.md               # API documentation instruction
│   ├── backend-docs.md           # Backend documentation instruction
│   └── database-docs.md          # Database documentation instruction
├── .env.example                  # Environment variable template
├── package.json
├── tsconfig.json
└── AGENTS.md                     # Agent instructions
```

---

## 4. Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 14+
- Cloudinary account (for image uploads)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env:
#   DATABASE_URL=postgresql://user:password@localhost:5432/suplain
#   JWT_SECRET=<random-256-bit-secret>
#   JWT_ACCESS_TOKEN_TTL=15m
#   CLOUDINARY_CLOUD_NAME=<your_cloud_name>
#   CLOUDINARY_API_KEY=<your_api_key>
#   CLOUDINARY_API_SECRET=<your_api_secret>

# 3. Run database migrations
npm run migrate:up

# 4. Start development server
npm run dev
# Server runs on http://localhost:8080
# API base: http://localhost:8080/api
```

### Production build

```bash
npm run build          # Compile TypeScript to dist/
npm start              # Run compiled output
```

---

## 5. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | JWT signing secret (min 256 bits) |
| `JWT_ACCESS_TOKEN_TTL` | Yes | Access token expiration (e.g., `15m`) |
| `JWT_REFRESH_TOKEN_TTL` | No | Refresh token TTL (currently unused) |
| `CLOUDINARY_CLOUD_NAME` | Yes (uploads) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes (uploads) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes (uploads) | Cloudinary API secret |
| `CORS_ORIGINS` | No | Allowed CORS origins (default: `http://localhost:3000`) |
| `PORT` | No | Server port (default: `8080`) |

---

## 6. API Summary

Full API documentation: see `docs/API.md`.

**Base URL:** `http://localhost:8080/api`

**Authentication:** `Authorization: Bearer <JWT_TOKEN>`

**Key endpoint groups:**

| Group | Endpoints | Auth |
|-------|-----------|------|
| Health | `GET /test-db` | No |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | No/No/Yes |
| Profile | `GET/PUT/DELETE /profile` | Yes |
| Business Profiles | `GET/POST/PUT/DELETE /business-profile` | No/Yes/Yes/Yes |
| Business Info | `POST /business-information` | Yes |
| Categories | `GET /categories`, `GET /categories/:id` | No |
| Product Units | `GET /product-units`, `GET /product-units/:id` | No |
| Products | `GET/POST/PUT/PATCH/DELETE /product` | No/Yes/Yes/Yes/Yes |
| Orders | `GET/POST/PATCH /orders` | Yes |
| Order Items | `GET/POST/PATCH/DELETE /orders/:id/items` | Yes |
| Order Status | `PATCH /orders/:id/status`, `PATCH /orders/:id/cancel` | Yes |
| Status History | `GET /orders/:id/status-history` | Yes |
| Stock Movements | `GET/POST /stock-movements` | Yes |

---

## 7. Authentication

### Flow

1. `POST /api/auth/register` or `POST /api/auth/login`
2. Password verified with `bcrypt.compare`
3. JWT access token generated: payload `{ userId, role }`, HS256, TTL from `JWT_ACCESS_TOKEN_TTL`
4. Token returned in response

### Token usage

- Header: `Authorization: Bearer <token>`
- Verified on every protected route via `authMiddleware`
- `req.user` populated with `{ id, role }`

### Limitations

- No refresh token implementation
- No token revocation
- No logout endpoint
- In-memory rate limiting (single instance only)

---

## 8. Database

Full database documentation: see `docs/DATABASE.md`.

**Key tables:** `users`, `business_profiles`, `business_information`, `categories`, `products`, `product_units`, `orders`, `order_items`, `order_status_histories`, `product_stock_movements`, `notifications`

**Migration runner:**
```bash
npm run migrate:up    # Apply migrations
npm run migrate:down  # Rollback last migration
```

---

## 9. Known Issues

| ID | Severity | Description | Location |
|----|----------|-------------|----------|
| DB-01 | Critical | `cancelOrderService` sets `status = 'cancelled'` but CHECK constraint does not include it | `src/services/order.service.ts:172`, `migrations/1007_create_orders.up.sql` |
| DB-02 | Critical | `createBusinessInformationService` passes user ID where business profile ID expected (FK violation) | `src/controllers/business-information.controller.ts:25` |
| TS-01 | Medium | Broken import in `src/types/express.d.ts` (`./auth.js` instead of `./role.types.js`) | `src/types/express.d.ts` |
| API-01 | Low | `sendSuccess` returns `succes` (typo) instead of `success` | `src/utils/response.ts:10` |
| AUTH-01 | Low | `JWT_REFRESH_TOKEN_TTL` configured but no refresh token implementation | `src/config/env.ts` |
| TXN-01 | Medium | Multi-query services not wrapped in transactions | `order.service.ts`, `stock-movements.service.ts` |

---

## 10. Security Considerations

- Passwords: bcrypt with 12 salt rounds
- SQL: All queries parameterized ($1, $2, ...)
- Auth: JWT HS256, 15-minute TTL
- Rate limiting: In-memory per route (not multi-instance safe)
- File uploads: MIME whitelist (JPEG/PNG/WEBP), 5 MB limit
- CORS: Configurable via `CORS_ORIGINS`
- Error disclosure: Generic 500 message, details logged server-side

**Gaps:**
- No refresh tokens
- No token revocation
- No structured logging
- In-memory rate limiting (single instance)
- No HTTPS enforcement in code (deployment-level)

---

## 11. Testing

No test files exist in the repository.

**Recommended approach:**
- Unit tests: Vitest with mocked `pool.query`
- Integration tests: supertest against running Express app
- Test database: Separate PostgreSQL instance with transaction rollback
- Critical paths: register -> login -> create order -> add items -> confirm -> complete

---

## 12. Development Conventions

- **Routes** contain only Express route definitions and middleware application
- **Controllers** parse request, call validation, call service, format response
- **Services** contain all SQL and business logic
- **Validations** contain Zod schemas only
- **Middleware** is reusable across routes
- **Utils** are pure functions with no Express dependencies
- Response helpers: `sendSuccess` and `sendError` from `src/utils/response.ts`

---

## 13. Deployment

### Development

```bash
npm run dev    # tsx watch mode
```

### Production

```bash
npm run build  # tsc -> dist/
npm start      # node dist/index.js
```

**Recommended:**
- PM2 for process management
- Nginx as reverse proxy (HTTPS termination)
- PostgreSQL with `sslmode=require`
- Redis for rate limiting (if scaling horizontally)
- Environment-specific secrets in secrets manager

---

*End of backend README.*
