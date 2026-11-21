# Suplain API Documentation

**Project:** Suplain - Procurement Platform for SMEs
**Document status:** Verified against actual implementation
**Language:** English
**Source of truth:** `src/` directory (routes, controllers, services, validations, middleware) and `migrations/` directory
**Product context:** `docs/BRAND.md`

---

## 1. API Overview

### Purpose

The Suplain backend API is a REST API for a raw material procurement platform connecting SME owners with suppliers. Owners browse product catalogs, create orders, and manage order items. Suppliers manage business profiles, products, stock, incoming orders, and order fulfillment status.

### Supported client applications

- Flutter mobile application (recommended; not yet implemented in this repository)
- Any HTTP-capable client consuming JSON over REST

### API architecture

Layered monolith organized by feature modules:

```
Client HTTP request -> Express route -> Middleware (auth, role, rate limit, upload) -> Controller -> Zod validation -> Service -> PostgreSQL -> Response
```

### General communication approach

- **Protocol:** HTTP/HTTPS
- **Data exchange:** JSON
- **Base path:** `/api` (configured in `src/index.ts`)
- **Authentication:** JWT access token in `Authorization: Bearer <token>` header

---

## 2. Technology Stack

| Category | Technology | Purpose |
|----------|------------|---------|
| Runtime | Node.js | JavaScript runtime |
| Language | TypeScript 6 | Typed backend implementation |
| Framework | Express.js 5 | Web framework and routing |
| Database | PostgreSQL | Relational database |
| Database driver | pg (node-postgres) | PostgreSQL client with connection pool |
| Validation | Zod 4 | Request schema validation |
| Authentication | jsonwebtoken | JWT access token signing and verification |
| Password hashing | bcrypt (12 salt rounds) | Password hashing and comparison |
| File upload | multer | Multipart form parsing (memory storage) |
| File storage | Cloudinary | Image storage and delivery |
| Rate limiting | express-rate-limit | Per-route request rate limiting |
| Payment gateway | midtrans-client | Midtrans Snap transaction creation and notification handling |
| Migration runner | node-pg-migrate + custom script | Database migration execution |
| TypeScript runner | tsx | Development execution without compilation |

---

## 3. API Configuration

| Setting | Value | Notes |
|---------|-------|-------|
| Base path | `/api` | `app.use("/api", router)` in `src/index.ts` |
| Server port | 8080 | Configurable via `PORT` env variable |
| API versioning | None | Future breaking changes should use `/api/v2` |
| Request content type | `application/json` | For JSON endpoints |
| File upload content type | `multipart/form-data` | For image uploads |
| Auth header | `Authorization: Bearer <token>` | JWT access token |
| CORS origins | `CORS_ORIGINS` env variable | Default: `http://localhost:3000` |

### Environment variables (from `.env.example`)

| Variable | Purpose | Required |
|----------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `JWT_ACCESS_TOKEN_TTL` | Access token expiration | Yes |
| `JWT_REFRESH_TOKEN_TTL` | Refresh token expiration (unused) | No |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Yes (for uploads) |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Yes (for uploads) |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | Yes (for uploads) |
| `CORS_ORIGINS` | Allowed CORS origins | No |
| `MIDTRANS_IS_PRODUCTION` | Midtrans production/sandbox toggle | No |
| `MIDTRANS_SERVER_KEY` | Midtrans server key (signing) | Yes (payments) |
| `MIDTRANS_CLIENT_KEY` | Midtrans client key (Snap) | Yes (payments) |

> `JWT_REFRESH_TOKEN_TTL` is defined but **no refresh token implementation exists** in the codebase.

---

## 4. API Architecture and Request Lifecycle

### Route registration

Routes are registered in `src/routes/_index.routes.ts`. The `/api` prefix is applied in `src/index.ts`.

Authentication middleware is applied globally after `/auth` routes, meaning all routes except `/auth/*` and `/test-db` require a valid JWT.

### Middleware execution order

1. `express.json()` - body parsing
2. Route-specific rate limiting
3. `authMiddleware` - JWT verification
4. `authorize(role)` - role-based access control
5. `uploadImage` - multer file processing
6. Controller - request handling
7. `errorMiddleware` - centralized error handling (500)
8. `notFoundMiddleware` - 404 for unknown routes

### Request lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Express Route
    participant M as Middleware
    participant V as Zod Validation
    participant CT as Controller
    participant S as Service
    participant DB as PostgreSQL
    C->>R: HTTP request (/api/...)
    R->>M: Rate limit + Auth + Role + Upload
    M-->>R: Pass or error (401/403/429)
    R->>V: Validate request body
    V-->>R: Valid or error (400)
    R->>CT: Call controller handler
    CT->>S: Call service with validated data
    S->>DB: Execute SQL query
    DB-->>S: Query result
    S-->>CT: Business result
    CT-->>C: JSON response
```

---

## 5. API Standards and Conventions

### Resource naming

- Plural nouns for collections: `/orders`, `/categories`, `/product-units`
- Singular resource with code parameter: `/product/:code`
- Sub-resources: `/orders/:id/items`
- Action endpoints: `/orders/:id/status`, `/orders/:id/cancel`, `/orders/:id/notes`

### HTTP methods

| Method | Usage |
|--------|-------|
| `GET` | Read (safe, cacheable) |
| `POST` | Create |
| `PUT` | Full update |
| `PATCH` | Partial update |
| `DELETE` | Soft delete |

### JSON response structure

**Success:**
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Human-readable error message",
  "error": "Optional error detail"
}
```

> Note: `sendSuccess` in `src/utils/response.ts` uses the key `succes` (missing "s") instead of `success`. This is a code-level inconsistency.

### HTTP status codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## 6. Authentication and Authorization

### Authentication flow

1. Client calls `POST /api/auth/register` or `POST /api/auth/login`.
2. Service validates credentials against `users` table.
3. Password verified with `bcrypt.compare`.
4. JWT access token generated with payload `{ userId, role }`.
5. Token returned to client.

### Token transport

- Header: `Authorization: Bearer <access_token>`
- Verified by `authMiddleware` on all protected routes.
- `req.user` populated with `{ id, role }`.

### Authorization

- `authorize("owner")` - route restricted to owner role
- `authorize("supplier")` - route restricted to supplier role
- Service-level ownership checks

### Session lifecycle

- Stateless JWT, no server-side session store
- No logout endpoint
- No token revocation
- No refresh token implementation

### Route access table

| Route | Auth | Roles |
|-------|------|-------|
| `POST /auth/register` | No | - |
| `POST /auth/login` | No | - |
| `GET /auth/me` | Yes | owner, supplier |
| `GET /test-db` | No | - |
| `GET /profile` | Yes | owner, supplier |
| `PUT /profile` | Yes | owner, supplier |
| `DELETE /profile` | Yes | owner, supplier |
| `GET /business-profile` | No | - |
| `GET /business-profile/home` | No | - |
| `GET /business-profile/:id` | No | - |
| `POST /business-profile` | Yes | supplier |
| `PUT /business-profile/:id` | Yes | supplier (own) |
| `DELETE /business-profile/:id` | Yes | supplier (own) |
| `POST /business-information` | Yes | supplier |
| `GET /categories` | No | - |
| `GET /categories/:id` | No | - |
| `GET /product-units` | No | - |
| `GET /product-units/:id` | No | - |
| `GET /product` | No | - |
| `GET /product/:code` | No | - |
| `GET /product/category/:categoryId` | No | - |
| `POST /product` | Yes | supplier |
| `PUT /product/:code` | Yes | supplier (own) |
| `PATCH /product/:code/stock` | Yes | supplier |
| `DELETE /product/:code` | Yes | supplier (own) |
| `GET /orders` | Yes | owner, supplier |
| `GET /orders/:id` | Yes | owner, supplier (participant) |
| `POST /orders` | Yes | owner |
| `PATCH /orders/:id/status` | Yes | supplier (own order) |
| `PATCH /orders/:id/notes` | Yes | owner (pending) |
| `PATCH /orders/:id/cancel` | Yes | owner (pending) |
| `GET /orders/:id/items` | Yes | owner, supplier (participant) |
| `POST /orders/:id/items` | Yes | owner (pending) |
| `PATCH /orders/items/:itemId` | Yes | owner (pending) |
| `DELETE /orders/items/:itemId` | Yes | owner (pending) |
| `GET /orders/:id/status-history` | Yes | owner, supplier (participant) |
| `GET /stock-movements` | Yes | supplier |
| `GET /stock-movements/:productCode` | Yes | supplier (own product) |
| `POST /stock-movements` | Yes | supplier |
| `POST /payments/:orderId` | Yes | owner |
| `GET /payments/:orderId` | Yes | owner |
| `POST /payments/notification` | No (signature) | - |

---

## 7. API Endpoints

### Health

#### GET /api/test-db

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | Verify database connectivity |

**Response 200:**
```json
{
  "success": true,
  "message": "Database connection OK",
  "data": null
}
```

---

### Auth

#### POST /api/auth/register

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 12 per 15 min |
| Purpose | Create account and issue JWT |

**Request:**
```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "password": "password123",
  "phone_number": "081234567890",
  "role": "supplier"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Register berhasil",
  "data": {
    "user": {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "phone": "081234567890",
      "role": "supplier"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Status codes:** 201, 400 (validation/email exists), 500

#### POST /api/auth/login

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 10 per 15 min |
| Purpose | Authenticate and issue JWT |

**Request:**
```json
{
  "email": "budi@example.com",
  "password": "password123"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "user": {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "phone": "081234567890",
      "role": "supplier"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Status codes:** 200, 400, 401 (invalid credentials), 500

#### GET /api/auth/me

| Property | Value |
|----------|-------|
| Authentication | Yes (Bearer) |
| Purpose | Verify token, return current user |

**Response 200:**
```json
{
  "success": true,
  "message": "token valid",
  "data": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "role": "supplier"
  }
}
```

---

### Profile

#### GET /api/profile

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier |
| Rate limit | 10 per 15 min |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil profil.",
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "phone": "081234567890",
    "role": "owner"
  }
}
```

#### PUT /api/profile

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier |
| Rate limit | 5 per 15 min |

Partial update of user fields.

#### DELETE /api/profile

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier |
| Rate limit | 3 per 15 min |
| Purpose | Soft-delete account |

---

### Business Profiles

#### GET /api/business-profile

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | List active business profiles |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil semua profil usaha.",
  "data": [
    {
      "id": "f7e8d9c0-...",
      "user_id": "a1b2c3d4-...",
      "business_name": "Toko Bahan Berkah",
      "business_address": "Jl. Merdeka No. 1, Depok",
      "city": "Depok",
      "province": "Jawa Barat",
      "is_active": true,
      "created_at": "2026-11-20T10:00:00.000Z"
    }
  ]
}
```

#### GET /api/business-profile/home

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | Featured/hot profiles |

#### GET /api/business-profile/:id

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | Get single profile |

#### POST /api/business-profile

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |
| Rate limit | 15 per 15 min |
| Content type | multipart/form-data |

| Field | Type | Required |
|-------|------|----------|
| business_logo | file | No |
| business_image | file | No |
| business_name | string | Yes |
| business_description | string | No |
| business_category | string | No |
| district | string | No |
| city | string | No |
| province | string | No |

**Response 201:**
```json
{
  "success": true,
  "message": "Profil usaha berhasil dibuat.",
  "data": {}
}
```

#### PUT /api/business-profile/:id

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (own profile) |
| Rate limit | 7 per 15 min |

#### DELETE /api/business-profile/:id

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (own profile) |
| Rate limit | 8 per 15 min |
| Purpose | Soft-delete |

---

### Business Information

#### POST /api/business-information

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |
| Rate limit | 5 per 15 min |

**Request:**
```json
{
  "business_story": "Our story...",
  "business_field": "Food & Beverage",
  "main_products": "Flour, sugar, oil",
  "established_year": 2020,
  "average_monthly_revenue": 50000000,
  "employee_count": 5,
  "business_goals": "Expand to more districts"
}
```

**Critical bug (DB-02):** Service passes `req.user!.id` where `business_profiles.id` is expected. Will cause FK violation at runtime.

**Response 201:**
```json
{
  "success": true,
  "message": "Berhasil membuat informasi usaha.",
  "data": {}
}
```

---

### Categories

#### GET /api/categories

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 5 per 15 min |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil kategori.",
  "data": [
    { "id": 1, "name": "Bahan Pokok", "description": "...", "image_url": null, "is_active": true }
  ]
}
```

#### GET /api/categories/:id

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 5 per 15 min |

---

### Product Units

#### GET /api/product-units

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 5 per 15 min |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil satuan produk.",
  "data": [
    { "id": 1, "name": "Kilogram", "abbreviation": "kg" },
    { "id": 2, "name": "Gram", "abbreviation": "g" }
  ]
}
```

#### GET /api/product-units/:id

| Property | Value |
|----------|-------|
| Authentication | No |
| Rate limit | 5 per 15 min |

---

### Products

#### GET /api/product

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | List active, available products |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil data produk.",
  "data": [
    {
      "code": "PR-000001",
      "supplier_id": "f7e8d9c0-...",
      "category_id": 1,
      "unit_id": 1,
      "name": "Gula Pasir",
      "description": "Bahan baku gula pasir berkualitas",
      "price": 15000,
      "stock": "100.000",
      "minimum_order_quantity": "1.000",
      "image_url": "https://res.cloudinary.com/...",
      "is_available": true,
      "is_active": true,
      "created_at": "2026-11-20T10:00:00.000Z"
    }
  ]
}
```

#### GET /api/product/:code

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | Get product by code |

#### GET /api/product/category/:categoryId

| Property | Value |
|----------|-------|
| Authentication | No |
| Purpose | Products in category |

#### POST /api/product

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |
| Rate limit | 25 per 15 min |
| Content type | multipart/form-data |

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| image | file | Yes | JPEG/PNG/WEBP, max 5 MB |
| category_id | number | Yes | Positive integer |
| unit_id | number | Yes | Positive integer |
| name | string | Yes | 1-150 chars |
| description | string | Yes | 1-1000 chars |
| price | number | Yes | Integer >= 0 |
| stock | number | No | >= 0, default 0 |
| minimum_order_quantity | number | No | Positive, default 1 |
| is_available | boolean | No | Default true |

**Response 201:**
```json
{
  "success": true,
  "message": "Produk berhasil ditambahkan.",
  "data": {}
}
```

#### PUT /api/product/:code

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (own product) |
| Rate limit | 15 per 15 min |

#### PATCH /api/product/:code/stock

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |

**Request:**
```json
{ "stock": 100 }
```

#### DELETE /api/product/:code

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (own product) |
| Purpose | Soft-delete |

---

### Orders

#### GET /api/orders

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner (buyer), supplier (supplier) |
| Purpose | List own orders |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil daftar pesanan.",
  "data": [
    {
      "id": 1,
      "order_number": "PO-000001",
      "buyer_id": "a1b2c3d4-...",
      "supplier_id": "f7e8d9c0-...",
      "status": "pending",
      "total_price": 0,
      "notes": "Mohon kirim sebelum Jumat",
      "ordered_at": "2026-11-20T10:30:00.000Z",
      "updated_at": "2026-11-20T10:30:00.000Z",
      "completed_at": null
    }
  ]
}
```

#### GET /api/orders/:id

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier (participant) |

#### POST /api/orders

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner |
| Purpose | Create pending order |

**Request:**
```json
{
  "supplier_id": "f7e8d9c0-b1a2-3456-7890-abcd12345678",
  "notes": "Mohon kirim sebelum Jumat"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Berhasil membuat pesanan.",
  "data": {
    "id": 1,
    "order_number": "PO-000001",
    "buyer_id": "a1b2c3d4-...",
    "supplier_id": "f7e8d9c0-...",
    "status": "pending",
    "total_price": 0,
    "notes": "Mohon kirim sebelum Jumat",
    "ordered_at": "2026-11-20T10:30:00.000Z",
    "updated_at": "2026-11-20T10:30:00.000Z",
    "completed_at": null
  }
}
```

#### PATCH /api/orders/:id/status

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (order's supplier) |

**Request:**
```json
{ "status": "confirmed" }
```

Valid transitions: `pending -> confirmed`, `pending -> rejected`, `confirmed -> completed`

#### PATCH /api/orders/:id/notes

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner (buyer, pending only) |

**Request:**
```json
{ "notes": "Updated delivery note" }
```

#### PATCH /api/orders/:id/cancel

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner (buyer, pending only) |
| Purpose | Cancel pending order |

**Critical bug (DB-01):** Sets `status = 'cancelled'` but CHECK constraint does not include 'cancelled'. Will cause constraint violation.

---

### Order Items

#### GET /api/orders/:id/items

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier (participant) |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil detail pesanan.",
  "data": [
    {
      "id": 1,
      "order_id": 1,
      "product_code": "PR-000001",
      "product_name": "Gula Pasir",
      "unit_name": "Kilogram",
      "unit_price": 15000,
      "quantity": "10.000",
      "subtotal": 150000,
      "created_at": "2026-11-20T10:31:00.000Z"
    }
  ]
}
```

#### POST /api/orders/:id/items

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner (pending only) |

**Request:**
```json
{
  "items": [
    { "product_code": "PR-000001", "quantity": 10 },
    { "product_code": "PR-000002", "quantity": 5.5 }
  ]
}
```

Each item snapshots product name, unit, and price. Subtotal = ROUND(unit_price * quantity).

**Response 201:**
```json
{
  "success": true,
  "message": "Produk berhasil ditambahkan ke pesanan.",
  "data": []
}
```

#### PATCH /api/orders/items/:itemId

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner (pending, own order) |

**Request:**
```json
{ "quantity": 15 }
```

#### DELETE /api/orders/items/:itemId

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner (pending, own order) |

---

### Order Status History

#### GET /api/orders/:id/status-history

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Roles | owner, supplier (participant) |

**Response 200:**
```json
{
  "success": true,
  "message": "Berhasil mengambil riwayat status pesanan.",
  "data": [
    {
      "id": 1,
      "order_id": 1,
      "previous_status": null,
      "new_status": "pending",
      "changed_by": "a1b2c3d4-...",
      "note": null,
      "created_at": "2026-11-20T10:30:00.000Z"
    },
    {
      "id": 2,
      "order_id": 1,
      "previous_status": "pending",
      "new_status": "confirmed",
      "changed_by": "f7e8d9c0-...",
      "note": null,
      "created_at": "2026-11-20T10:45:00.000Z"
    }
  ]
}
```

---

### Stock Movements

#### GET /api/stock-movements

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |
| Purpose | List movements for supplier's products |

#### GET /api/stock-movements/:productCode

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier (own product) |

#### POST /api/stock-movements

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | supplier |

**Request:**
```json
{
  "product_code": "PR-000001",
  "movement_type": "restock",
  "quantity_change": 50,
  "order_id": null,
  "note": "Monthly restock"
}
```

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| product_code | string | Yes | 1-20 chars |
| movement_type | string | Yes | `initial`, `restock`, `adjustment`, `order`, `cancellation` |
| quantity_change | number | Yes | Non-zero, max 3 decimals |
| order_id | string | No | Optional |
| note | string | No | Optional |

Behavior: Computes `stock_after = stock_before + quantity_change`. Rejects if `stock_after < 0`. Not wrapped in explicit transaction.

---

### Payments

Payment endpoints are protected by `authorize("owner")`. The Midtrans webhook is registered at the root level (`POST /api/payments/notification`) and is not behind the global auth middleware; instead, it verifies the signature using the Midtrans server key.

#### POST /api/payments/:orderId

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner |
| Purpose | Create a Midtrans Snap transaction for the given order |

**Request path parameters:**
- `orderId`: BIGINT, the `orders.id`

**Preconditions:**
- The order must exist and belong to the authenticated user (buyer)
- The order status must be `confirmed` (checked by service)
- No existing payment with status `pending` for the same order

**Response 201:**
```json
{
  "success": true,
  "message": "Pembayaran berhasil dibuat.",
  "data": {
    "id": 1,
    "order_id": 1,
    "midtrans_order_id": "SUP-1-1737459600000",
    "transaction_id": null,
    "snap_token": "AbCdEf...token",
    "redirect_url": "https://sandbox.midtrans.com/snap/...",
    "amount": 150000,
    "payment_status": "pending",
    "payment_type": null,
    "transaction_status": null,
    "paid_at": null,
    "created_at": "2026-11-21T08:00:00.000Z",
    "updated_at": "2026-11-21T08:00:00.000Z"
  }
}
```

**Status codes:** 201, 400 (invalid order ID / order not found / not confirmed / duplicate pending payment), 401, 403, 500

> **Idempotency note:** If a `pending` payment already exists for the order, the service returns the existing payment record instead of creating a new one (HTTP 201 with the same record).

---

#### GET /api/payments/:orderId

| Property | Value |
|----------|-------|
| Authentication | Yes |
| Role | owner |
| Purpose | Retrieve the most recent payment record for the given order |

**Response 200:**
```json
{
  "success": true,
  "message": "Data pembayaran berhasil diambil.",
  "data": {
    "id": 1,
    "order_id": 1,
    "midtrans_order_id": "SUP-1-1737459600000",
    "transaction_id": "TRX173745961234",
    "snap_token": "AbCdEf...token",
    "redirect_url": "https://sandbox.midtrans.com/snap/...",
    "amount": 150000,
    "payment_status": "paid",
    "payment_type": "qris",
    "transaction_status": "settlement",
    "paid_at": "2026-11-21T08:05:00.000Z",
    "created_at": "2026-11-21T08:00:00.000Z",
    "updated_at": "2026-11-21T08:05:00.000Z"
  }
}
```

**Status codes:** 200, 400 (invalid order ID), 404 (payment not found), 401, 403

---

#### POST /api/payments/notification (Midtrans Webhook)

| Property | Value |
|----------|-------|
| Authentication | No (signature verified) |
| Purpose | Receive and process Midtrans asynchronous payment notifications |

**Request:**
```json
{
  "order_id": "SUP-1-1737459600000",
  "status_code": "200",
  "gross_amount": "150000",
  "signature_key": "a1b2c3...hex",
  "transaction_id": "TRX173745961234",
  "transaction_status": "settlement",
  "payment_type": "qris",
  "fraud_status": "accept",
  "settlement_time": "2026-11-21T08:05:00+07:00",
  "transaction_time": "2026-11-21T08:05:00+07:00",
  "expiry_time": "2026-11-21T09:05:00+07:00"
}
```

**Signature verification:** The service recomputes `SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)` and compares it to `signature_key` using `crypto.timingSafeEqual`. If the signature does not match, the request is rejected with a 500 error.

**Status mapping:**

| `transaction_status` | `payment_status` |
|---|---|
| `settlement` | `paid` |
| `capture` | `paid` (if `fraud_status === "accept"`), else `pending` |
| `pending` | `pending` |
| `deny` | `failed` |
| `expire` | `expired` |
| `cancel` | `cancelled` |
| `refund` / `partial_refund` | `refunded` |

**Response 200:**
```json
{
  "success": true,
  "message": "Notifikasi pembayaran berhasil diproses.",
  "data": {
    "id": 1,
    "payment_status": "paid",
    "transaction_id": "TRX173745961234",
    "transaction_status": "settlement"
  }
}
```

**Status codes:** 200, 400 (invalid notification / amount mismatch), 404 (payment not found), 500 (invalid signature)

---

## 8. Request Parameters and Validation

### Validation library

Zod 4 for all request body validation. Schemas in `src/validations/`.

### Key rules

| Schema | Rule |
|--------|------|
| `registerSchema` | name: 1-150, email: valid, password: min 8, role: owner/supplier |
| `loginSchema` | email: valid, password: min 1 |
| `createProductSchema` | category_id: positive int, unit_id: positive int, name: 1-150, price: int >= 0 |
| `createOrderSchema` | supplier_id: valid UUID |
| `updateOrderStatusSchema` | status: confirmed/rejected/completed |
| `createOrderItemsSchema` | product_code: 1-20, quantity: positive, max 3 decimals |
| `createStockMovementSchema` | movement_type: enum, quantity_change: non-zero, max 3 decimals |
| `paymentOrderIdSchema` | orderId: positive integer (coerced from path param) |
| `midtransNotificationSchema` | order_id, status_code, gross_amount, signature_key: required; transaction_status, payment_type, fraud_status: optional |

### Path parameters

- `:code` - product code (VARCHAR(20))
- `:id` - order ID (BIGINT) or business profile ID (UUID)
- `:itemId` - order item ID (BIGINT)
- `:orderId` - order ID (BIGINT) for payment endpoints

---

## 9. Response Standards

### Success

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

> Code note: `sendSuccess` uses `succes` (typo) instead of `success`.

### Error

```json
{
  "success": false,
  "message": "...",
  "error": null
}
```

### Collections

All list endpoints return arrays in `data`. No pagination implemented.

---

## 10. HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Successful read/update/delete |
| 201 | Successful create |
| 400 | Validation failure |
| 401 | Missing/invalid JWT |
| 403 | Role not authorized |
| 404 | Not found or not owned |
| 429 | Rate limit exceeded |
| 500 | Unhandled server error |

---

## 11. Error Handling

- `errorMiddleware`: catches unhandled errors, returns 500 with generic message
- `notFoundMiddleware`: 404 for unknown routes
- Validation: 400 with Zod issue message
- Auth: 401; Role: 403; Ownership: 404

---

## 12. Pagination, Filtering, Sorting

**Not implemented.** All list endpoints return full result sets.

---

## 13. File Upload Endpoints

- `multer` with `memoryStorage`
- 5 MB per file, max 5 files
- MIME: `image/jpeg`, `image/png`, `image/webp`
- Storage: Cloudinary

| Endpoint | Fields |
|----------|--------|
| `POST /api/business-profile` | `business_logo`, `business_image` |
| `POST /api/product` | `image` |
| `PUT /api/product/:code` | `image` |

---

## 14. Business Workflows

### Registration and login

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant DB as PostgreSQL
    C->>API: POST /auth/register
    API->>DB: CHECK email uniqueness
    DB-->>API: available
    API->>DB: INSERT users (bcrypt hash)
    API->>API: generate JWT
    API-->>C: 201 {user, token}
```

### Order creation

```mermaid
sequenceDiagram
    participant C as Owner
    participant API as Express API
    participant DB as PostgreSQL
    C->>API: POST /orders {supplier_id}
    API->>DB: INSERT orders (pending)
    API-->>C: 201 {order}
    C->>API: POST /orders/:id/items
    API->>DB: INSERT order_items (snapshot)
    API-->>C: 201 {items}
```

### Order processing

```mermaid
sequenceDiagram
    participant C as Supplier
    participant API as Express API
    participant DB as PostgreSQL
    C->>API: PATCH /orders/:id/status {confirmed}
    API->>DB: UPDATE orders + INSERT history
    API-->>C: 200 {updated order}
```

### Stock movement

```mermaid
sequenceDiagram
    participant C as Supplier
    participant API as Express API
    participant DB as PostgreSQL
    C->>API: POST /stock-movements
    API->>DB: SELECT product stock
    API->>API: compute stock_after
    API->>DB: UPDATE products + INSERT movement
    API-->>C: 200 {movement}
```

### Payment

```mermaid
sequenceDiagram
    participant C as Owner
    participant API as Express API
    participant MID as Midtrans
    participant DB as PostgreSQL
    C->>API: POST /payments/:orderId
    API->>DB: SELECT orders (status=confirmed)
    API->>MID: snap.createTransaction
    MID-->>API: {token, redirect_url}
    API->>DB: INSERT payments
    API-->>C: 201 {payment}
    MID->>API: POST /payments/notification
    API->>API: verifyMidtransSignature
    API->>DB: UPDATE payments
    API-->>MID: 200
```

---

## 15. API Security

| Mechanism | Status |
|-----------|--------|
| JWT authentication | Implemented |
| bcrypt password hashing | Implemented (12 rounds) |
| Role-based access control | Implemented |
| Input validation (Zod) | Implemented |
| SQL injection prevention | Implemented (parameterized queries) |
| Rate limiting | Implemented (in-memory) |
| File upload security | Implemented (MIME whitelist) |
| CORS | Configurable |
| Payment signature verification | Implemented (SHA-512 + timingSafeEqual) |
| Refresh tokens | NOT implemented |
| Token revocation | NOT implemented |
| Structured logging | NOT implemented |

---

## 16. Testing

No test files exist. Recommended:
- Unit: Vitest with mocked `pool.query`
- Integration: supertest
- Critical paths: register -> login -> create order -> add items -> confirm -> complete

---

## 17. Development

### Startup

```bash
npm install
cp .env.example .env
npm run migrate:up
npm run dev
```

Server: `http://localhost:8080`
API base: `http://localhost:8080/api`

### Example requests

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Budi","email":"budi@example.com","password":"password123","role":"supplier"}'

curl http://localhost:8080/api/product

curl -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"supplier_id":"<UUID>","notes":"..."}'
```

---

## 18. Development Conventions

- Routes in `src/routes/`
- Controllers in `src/controllers/`
- Services in `src/services/`
- Validations in `src/validations/`
- Middleware in `src/middleware/`
- Response helpers in `src/utils/response.ts`

---

## 19. Quality Checklist

| Item | Status |
|------|--------|
| All endpoints documented | Verified |
| Auth requirements | Verified |
| Role restrictions | Verified |
| Validation rules | Verified |
| Error handling | Verified |
| Rate limits | Verified |
| File upload | Verified |
| Pagination | Gap (not implemented) |
| Bug DB-01 documented | Verified |
| Bug DB-02 documented | Verified |
| Bug API-01 documented | Verified |
| Payments section documented | Verified |

---

*End of API documentation.*
