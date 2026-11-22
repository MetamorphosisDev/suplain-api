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

## Table of Contents

- [Overview](#1-overview)
- [Technology Stack](#2-technology-stack)
- [Project Structure](#3-project-structure)
- [System Architecture](#4-system-architecture)
- [Getting Started](#5-getting-started)
- [Environment Variables](#6-environment-variables)
- [API Summary](#7-api-summary)
- [Authentication](#8-authentication)
- [Database](#9-database)
- [API Workflow](#10-api-workflow)
- [Known Issues](#11-known-issues)
- [Security Considerations](#12-security-considerations)
- [Testing](#13-testing)
- [Development Conventions](#14-development-conventions)
- [Deployment](#15-deployment)

---

## 1. Overview

The Suplain backend is a REST API for a digital platform connecting MSME owners with raw material suppliers.

Owners can browse product catalogs, create purchase orders, and track order fulfillment. Suppliers can manage business profiles, product catalogs, stock levels, and incoming orders.

**Architecture:** Layered monolith with feature-organized modules.

The application follows a straightforward architecture:

`Routes → Controllers → Validations → Services → PostgreSQL`

The project does not use microservices, an ORM, or a separate repository layer. Services communicate directly with PostgreSQL through `pool.query`.

### Key Characteristics

- Stateless JWT authentication.
- Role-based authorization for owners and suppliers.
- Zod request validation.
- Parameterized SQL queries.
- Cloudinary for image storage.
- Rate limiting for API protection.
- PostgreSQL relational database.

---

## 2. Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Runtime | Node.js | 20+ |
| Language | TypeScript | 6.x |
| Framework | Express.js | 5.x |
| Database | PostgreSQL | 14+ |
| Database Driver | pg (node-postgres) | 8.x |
| Validation | Zod | 4.x |
| Authentication | jsonwebtoken | 9.x |
| Password Hashing | bcrypt | 6.x |
| File Upload | Multer | 2.x |
| Image Storage | Cloudinary | 2.x |
| Rate Limiting | express-rate-limit | 8.x |
| Migrations | node-pg-migrate | 9.x |
| Dev Runner | tsx | 4.x |
| Payment Gateway | midtrans-client | 1.x |

---

## 3. Project Structure

```
suplain_api/
├── src/
│   ├── index.ts                  # Express app entry point, middleware setup
│   ├── config/
│   │   ├── db.ts                 # PostgreSQL pool
│   │   ├── env.ts                # Environment variable parsing
│   │   └── midtrans.ts           # Midtrans Snap client initialization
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
│   │   ├── category.routes.ts
│   │   ├── product-unit.routes.ts
│   │   ├── product.routes.ts
│   │   ├── order.routes.ts
│   │   ├── order-item.routes.ts
│   │   ├── order-status-history.routes.ts
│   │   ├── product-stock-movement.routes.ts
│   │   └── payment.routes.ts     # Payment gateway routes
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── profile.controller.ts
│   │   ├── business-profiles.controller.ts
│   │   ├── business-information.controller.ts
│   │   ├── category.controller.ts
│   │   ├── product-unit.controller.ts
│   │   ├── product.controller.ts
│   │   ├── order.controller.ts
│   │   ├── order-item.controller.ts
│   │   ├── order-status-history.controller.ts
│   │   ├── product-stock-movement.ts # (no .controller suffix)
│   │   └── payment.controller.ts # Payment gateway controller
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── profile.service.ts
│   │   ├── business-profiles.service.ts
│   │   ├── business-information.service.ts
│   │   ├── category.service.ts
│   │   ├── product-unit.service.ts
│   │   ├── product.service.ts
│   │   ├── order.service.ts
│   │   ├── order-item.service.ts
│   │   ├── order-status-history.service.ts
│   │   ├── product-stock-movement.service.ts
│   │   └── payment.service.ts    # Midtrans transaction logic
│   ├── validations/
│   │   ├── auth.validation.ts
│   │   ├── profile.validation.ts
│   │   ├── business-profile.validation.ts
│   │   ├── business-information.validation.ts
│   │   ├── product.validation.ts
│   │   ├── order.validation.ts
│   │   ├── order-item.validation.ts
│   │   ├── order-status-history.validation.ts
│   │   ├── product-stock-movement.validation.ts
│   │   └── payment.validation.ts # Zod schemas for payment
│   ├── types/
│   │   ├── express.d.ts          # req.user typing
│   │   └── role.types.ts         # UserRole type
│   └── utils/
│       ├── cloudinary-upload.js  # Cloudinary upload helper
│       ├── jwt.ts                # JWT token generation
│       ├── password.ts           # bcrypt hash/compare
│       ├── response.ts           # sendSuccess/sendError
│       └── midtrans-sign.ts      # Midtrans SHA-512 signature verification
├── migrations/
│   ├── 901_enable_pgcrypto.up.sql
│   ├── 901_enable_pgcrypto.down.sql
│   ├── 902_create_set_updated_at_function.up.sql
│   ├── 902_create_set_updated_at_function.down.sql
│   ├── 1001_create_users.up.sql
│   ├── 1001_create_users.down.sql
│   ├── 1002_create_business_profiles.up.sql
│   ├── 1002_create_business_profiles.down.sql
│   ├── 1003_create_business_information.up.sql
│   ├── 1003_create_business_information.down.sql
│   ├── 1004_create_categories.up.sql
│   ├── 1004_create_categories.down.sql
│   ├── 1005_create_product_units.up.sql
│   ├── 1005_create_product_units.down.sql
│   ├── 1006_create_products.up.sql
│   ├── 1006_create_products.down.sql
│   ├── 1007_create_orders.up.sql
│   ├── 1007_create_orders.down.sql
│   ├── 1008_create_order_items.up.sql
│   ├── 1008_create_order_items.down.sql
│   ├── 1009_create_product_stock_movements.up.sql
│   ├── 1009_create_product_stock_movements.down.sql
│   ├── 1010_create_order_status_histories.up.sql
│   ├── 1010_create_order_status_histories.down.sql
│   ├── 1011_create_notifications.up.sql
│   ├── 1011_create_notificatons.down.sql
│   ├── 1012_create_payment.up.sql
│   └── 1012_create_payment.down.sql
├── scripts/
│   └── migrate.ts
├── src/
│   ├── index.ts
│   ├── config/
│   │   ├── cloudinary.ts
│   │   ├── db.ts
│   │   ├── env.ts
│   │   └── midtrans.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── business-information.controller.ts
│   │   ├── business-profiles.controller.ts
│   │   ├── category.controller.ts
│   │   ├── health.ts
│   │   ├── product-unit.controller.ts
│   │   ├── product.controller.ts
│   │   ├── profile.controller.ts
│   │   ├── order.controller.ts
│   │   ├── order-item.controller.ts
│   │   ├── order-status-history.controller.ts
│   │   └── product-stock-movement.controller.ts
│   ├── middleware/
│   │   ├── settings/
│   │   │   ├── error.middleware.ts
│   │   │   ├── not-found.middleware.ts
│   │   │   └── rate-limit.middleware.ts
│   │   ├── auth.middleware.ts
│   │   ├── role.middleware.ts
│   │   └── upload.middleware.ts
│   ├── routes/
│   │   ├── _index.routes.ts
│   │   ├── auth.routes.ts
│   │   ├── business-information.routes.ts
│   │   ├── business-profiles.routes.ts
│   │   ├── category.routes.ts
│   │   ├── order-item.routes.ts
│   │   ├── order-status-history.routes.ts
│   │   ├── order.routes.ts
│   │   ├── product-stock-movement.routes.ts
│   │   ├── product-unit.routes.ts
│   │   ├── product.routes.ts
│   │   └── profile.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── business-information.service.ts
│   │   ├── business-profiles.service.ts
│   │   ├── category.service.ts
│   │   ├── product-unit.service.ts
│   │   ├── product.service.ts
│   │   ├── profile.service.ts
│   │   ├── order.service.ts
│   │   ├── order-item.service.ts
│   │   ├── order-status-history.service.ts
│   │   └── product-stock-movement.service.ts
│   ├── types/
│   │   ├── express.d.ts
│   │   └── role.types.ts
│   ├── utils/
│   │   ├── cloudinary-upload.ts
│   │   ├── jwt.ts
│   │   ├── password.ts
│   │   └── response.ts
│   └── validations/
│       ├── auth.validation.ts
│       ├── business-information.validation.ts
│       ├── business-profile.validation.ts
│       ├── order-item.validation.ts
│       ├── order-status-history.validation.ts
│       ├── order.validation.ts
│       ├── product-stock-movement.validation.ts
│       ├── product.validation.ts
│       └── profile.validation.ts
├── .env.example
├── .gitignore
├── AGENTS.md
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

---

## 4. System Architecture

Suplain uses a layered monolithic architecture to separate application responsibilities and maintain a clear code structure.

### Architecture Diagram

```mermaid
flowchart TD
    A["Client Applications<br/>Flutter / Web"] --> B["Express.js API"]

    B --> C["Middleware"]
    C --> D["Routes"]
    D --> E["Controllers"]
    E --> F["Zod Validation"]
    F --> G["Services"]

    G --> H[("PostgreSQL")]
    G --> I["Cloudinary"]

    style B fill:#075E54,color:#ffffff,stroke:#075E54
    style H fill:#DDF3EC,color:#183D37,stroke:#0F8B78
    style I fill:#DDF3EC,color:#183D37,stroke:#0F8B78
```

### Layer Responsibilities

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints and middleware. |
| Middleware | Handle authentication, authorization, uploads, and rate limiting. |
| Controllers | Handle HTTP requests and responses. |
| Validations | Validate incoming request data using Zod. |
| Services | Handle business logic and database operations. |
| Config | Configure database, environment, and external services. |
| Utils | Provide reusable helper functions. |

---

## 5. Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js 20 or higher.
- npm.
- PostgreSQL 14 or higher.
- Cloudinary account for product image uploads.

### Installation

**1. Clone the repository**

```bash
git clone <repository-url>
cd suplain-api
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

```bash
cp .env.example .env
```

Update the `.env` file with your configuration.

```env
DATABASE_URL=postgresql://user:password@localhost:5432/suplain

JWT_SECRET=your-secret-key
JWT_ACCESS_TOKEN_TTL=15m

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

**4. Run database migrations**

```bash
npm run migrate:up
```

**5. Start the development server**

```bash
npm run dev
```

The development server runs at:

```text
http://localhost:8080
```

API base URL:

```text
http://localhost:8080/api
```

### Production Build

```bash
npm run build
npm start
```

---

## 6. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | JWT signing secret (min 256 bits) |
| `JWT_ACCESS_TOKEN_TTL` | Yes | Access token expiration (e.g., `15m`) |
| `JWT_REFRESH_TOKEN_TTL` | No | Refresh token TTL (currently unused) |
| `CLOUDINARY_CLOUD_NAME` | Yes (uploads) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes (uploads) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes (uploads) | Cloudinary API secret |
| `CORS_ORIGINS` | No | Allowed CORS origins (default: `http://localhost:3000`) |
| `PORT` | No | Server port (default: `8080`) |
| `MIDTRANS_IS_PRODUCTION` | Yes (payments) | `true`/`false` sandbox toggle |
| `MIDTRANS_SERVER_KEY` | Yes (payments) | Midtrans server key |
| `MIDTRANS_CLIENT_KEY` | Yes (payments) | Midtrans client key |

> Never commit your `.env` file or expose private API credentials.

---

## 7. API Summary

Full API documentation: [docs/API.md](docs/API.md).

**Base URL:**

```text
http://localhost:8080/api
```

**Authentication:**

```http
Authorization: Bearer <JWT_TOKEN>
```

### Endpoint Groups

| Group | Main Endpoints | Authentication |
|---|---|---|
| Health | `GET /test-db` | No |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | No/No/Yes |
| Profile | `GET/PUT/DELETE /profile` | Yes |
| Business Profiles | `GET/POST/PUT/DELETE /business-profile` | Yes/Yes/Yes/Yes |
| Business Info | `POST /business-information` | Yes |
| Categories | `GET /catalog/categories`, `GET /catalog/categories/:id` | Yes |
| Product Units | `GET /catalog/product-units`, `GET /catalog/product-units/:id` | Yes |
| Products | `GET/POST/PUT/PATCH/DELETE /catalog/product` | Yes/Yes/Yes/Yes/Yes |
| Orders | `GET/POST/PATCH /orders` | Yes |
| Order Items | `GET/POST/PATCH/DELETE /orders/:id/items` | Yes |
| Order Status | `PATCH /orders/:id/status`, `PATCH /orders/:id/cancel` | Yes |
| Status History | `GET /orders/:id/status-history` | Yes |
| Stock Movements | `GET /catalog/stock-movements`, `GET /catalog/stock-movements/:productCode` | Yes |
| Payments | `POST /payments/:orderId`, `GET /payments/:orderId` | Yes (owner) |
| Midtrans Webhook | `POST /payments/notification` | No (signature verified) |

For detailed HTTP methods, request parameters, validation rules, and response examples, refer to [API Documentation](docs/API.md).

---

## 8. Authentication

Suplain uses JSON Web Tokens (JWT) for stateless authentication.

### Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant API as Express API
    participant Auth as Auth Service
    participant DB as PostgreSQL

    User->>API: Submit login credentials
    API->>Auth: Validate credentials
    Auth->>DB: Find user account
    DB-->>Auth: User data
    Auth->>Auth: Verify password with bcrypt
    Auth->>Auth: Generate JWT
    Auth-->>API: Access token
    API-->>User: Authentication response
```

### Token Usage

Include the access token in the request header:

```http
Authorization: Bearer <token>
```

The authentication middleware verifies the token and attaches the authenticated user information to `req.user`.

### Authorization

Suplain supports two user roles:

| Role | Description |
|---|---|
| `owner` | MSME owners who purchase business supplies. |
| `supplier` | Suppliers who provide products and process orders. |

Role-based middleware protects endpoints according to the user's permissions.

### Current Authentication Limitations

- Access token authentication.
- No refresh token implementation.
- No token revocation.
- No logout endpoint.
- In-memory rate limiting is limited to a single application instance.

---

## 9. Database

Suplain uses PostgreSQL as its primary relational database.

### Database Tables

| Table | Description |
|---|---|
| `users` | Stores user accounts and roles. |
| `business_profiles` | Stores business profile information. |
| `business_information` | Stores additional business contact and address information. |
| `categories` | Stores product categories. |
| `product_units` | Stores product measurement units. |
| `products` | Stores supplier product catalogs. |
| `orders` | Stores procurement transactions. |
| `order_items` | Stores individual products within an order. |
| `product_stock_movements` | Records product stock changes. |
| `order_status_histories` | Records order status changes. |
| `notifications` | Stores application notifications. |
| `payments` | Stores Midtrans payment transactions. |

### Database Schema

The following image illustrates the database structure and relationships used by Suplain.

<div align="center">
  <img
    src="assets/database-schema.svg"
    alt="Suplain Database Schema"
    width="100%"
  />
  <p><em>Suplain PostgreSQL Database Schema</em></p>
</div>

For detailed table definitions, columns, primary keys, foreign keys, and relationships, see [docs/DATABASE.md](docs/DATABASE.md).

### Database Migrations

Suplain uses migration files to manage database schema changes.

```bash
# Apply migrations
npm run migrate:up

# Rollback the last migration
npm run migrate:down
```

**Payment gateway:** Midtrans Snap (see `docs/API.md` section on Payments and `docs/DATABASE.md` for the `payments` table).

---

## 10. API Workflow

This section illustrates the main procurement workflow between MSME owners and suppliers.

### Procurement Workflow

```mermaid
flowchart TD
    A["Owner Login"] --> B["Browse Products"]
    B --> C["Select Products"]
    C --> D["Create Order"]

    D --> E["Supplier Receives Order"]
    E --> F{"Supplier Decision"}

    F -->|Accept| G["Confirm Order"]
    F -->|Reject| H["Reject Order"]

    G --> I["Process Order"]
    I --> J["Complete Order"]

    H --> K["Order History"]
    J --> K

    style A fill:#DDF3EC,color:#183D37
    style G fill:#075E54,color:#ffffff
    style J fill:#075E54,color:#ffffff
    style H fill:#FCE8E6,color:#8B2929
```

### Main Workflow Steps

1. Owners register and authenticate.
2. Suppliers manage their business profiles and product catalogs.
3. Owners browse available products.
4. Owners create procurement orders.
5. Suppliers receive and process incoming orders.
6. Suppliers update order statuses.
7. Owners monitor their order progress.
8. Order activities are recorded in order history.

---

## 11. Known Issues

The following issues were identified during the previous project review and should be verified against the current codebase.

| ID | Severity | Description | Location |
|---|---|---|---|
| DB-01 | ~~Critical~~ (Fixed) | ~~`cancelOrderService` sets `status = 'cancelled'`, but the database CHECK constraint does not include it.~~ Fixed by migration `1013_fix_order_status_constraints`. | `order.service.ts`, orders migration |
| DB-02 | Critical | Business information service passes a user ID where a business profile ID is expected. | `business-information.controller.ts` |
| TS-01 | Medium | Incorrect import in `express.d.ts`. | `src/types/express.d.ts` |
| API-01 | Low | Response helper may return `succes` instead of `success`. | `src/utils/response.ts` |
| AUTH-01 | Low | Refresh token TTL is configured but refresh token functionality is not implemented. | `src/config/env.ts` |
| TXN-01 | Medium | Some multi-query services are not wrapped in database transactions. | Order and stock movement services |

> These are previously identified findings, not confirmation that every issue still exists. Verify them before treating them as unresolved.

---

## 12. Security Considerations

Suplain applies several security practices:

- Passwords: bcrypt with 12 salt rounds
- SQL: All queries parameterized ($1, $2, ...)
- Auth: JWT HS256, 15-minute TTL
- Rate limiting: In-memory per route (not multi-instance safe)
- File uploads: MIME whitelist (JPEG/PNG/WEBP), 5 MB limit
- CORS: Configurable via `CORS_ORIGINS`
- Error disclosure: Generic 500 message, details logged server-side
- Payment: Midtrans signature verified with SHA-512 + `crypto.timingSafeEqual`

- **Password Hashing:** Passwords are hashed using bcrypt.
- **Authentication:** JWT protects authenticated endpoints.
- **Authorization:** Role-based middleware restricts access.
- **SQL Injection Protection:** Parameterized SQL queries are used.
- **Request Validation:** Zod validates incoming request data.
- **File Upload Validation:** Uploaded images are restricted by file type and size.
- **Rate Limiting:** API requests are rate-limited.
- **CORS:** Cross-origin access is configurable.
- **Error Handling:** Generic error responses prevent unnecessary internal information disclosure.

### Security Improvements

The following areas can be improved as the project develops:

- Refresh token support.
- Token revocation.
- Centralized rate limiting for multiple instances.
- Structured application logging.
- Database transaction consistency.
- Production HTTPS configuration.

---

## 13. Testing

Automated test coverage is not yet documented as part of the current project.

### Recommended Testing Strategy

| Test Type | Recommended Tool | Purpose |
|---|---|---|
| Unit Testing | Vitest | Test individual services and utilities. |
| API Integration | Supertest | Test Express endpoints. |
| Database Testing | PostgreSQL test database | Verify database operations. |
| API Manual Testing | Bruno | Test HTTP requests and responses. |

### Important Test Scenarios

- User registration and login.
- JWT authentication and role authorization.
- Product creation and updates.
- Product image uploads.
- Order creation and item management.
- Order status transitions.
- Stock movement records.
- Request validation and error responses.

---

## 14. Development Conventions

The project follows a layered backend structure.

| Directory | Responsibility |
|---|---|
| `config/` | Application and external service configuration. |
| `controllers/` | HTTP request and response handling. |
| `middleware/` | Authentication, authorization, uploads, and other reusable middleware. |
| `routes/` | API endpoint definitions. |
| `services/` | Business logic and database queries. |
| `types/` | TypeScript type definitions. |
| `utils/` | Reusable helper functions. |
| `validations/` | Zod validation schemas. |

### Development Guidelines

- Keep routes focused on endpoint definitions.
- Keep controllers focused on HTTP handling.
- Put business logic and SQL queries in services.
- Keep validation schemas separate from controllers.
- Use parameterized SQL queries.
- Reuse common response utilities.
- Keep environment variables outside the source code.
- Use TypeScript types consistently.

---

## 15. Deployment

### Development

Start the development server:

```bash
npm run dev
```

### Production Build

Compile the TypeScript source:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

### Production Recommendations

- Use HTTPS for all production API traffic.
- Keep environment variables in a secure secrets manager.
- Use managed PostgreSQL with SSL enabled.
- Configure production CORS origins explicitly.
- Use centralized rate limiting if running multiple instances.
- Monitor application errors and database performance.
- Run database migrations before deploying application changes.

---

<div align="center">
  <p>
    <strong>Suplain Backend</strong>
  </p>
  <p>
    Simplifying Supplies, Supporting Businesses.
  </p>
  <sub>Built to support a more organized procurement experience for MSMEs.</sub>
</div>