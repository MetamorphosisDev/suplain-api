# Suplain Database Documentation

**Project:** Suplain - Procurement Platform for SMEs
**Document status:** Verified against actual migrations
**Language:** English
**Source of truth:** `migrations/` directory

---

## 1. Database Overview

### Technology

- **Engine:** PostgreSQL
- **Driver:** pg (node-postgres)
- **Connection pool:** Configured in `src/config/db.ts`
- **Migration runner:** Custom script (`scripts/migrate.ts`) using `node-pg-migrate`

### Database architecture

Single PostgreSQL database. All application data is stored in relational tables. No caching layer, no separate analytics database, no document store.

### Schemas

Single default schema (`public`). No schema separation.

### Connection configuration

| Setting | Value | Notes |
|---------|-------|-------|
| Connection string | `DATABASE_URL` env variable | Format: `postgresql://user:pass@host:5432/db` |
| Pool size | Default pg pool | Tunable via `pg` Pool options |
| SSL | Not configured | Should use `sslmode=require` in production |

---

## 2. Entity Relationship Overview

```mermaid
erDiagram
    users ||--o{ business_profiles : "creates"
    users ||--o{ business_information : "provides"
    users ||--o{ orders : "buys/supplies"
    users ||--o{ products : "supplies"
    business_profiles ||--o{ business_information : "extends"
    categories ||--o{ products : "contains"
    product_units ||--o{ products : "measured_in"
    products ||--o{ order_items : "referenced_in"
    orders ||--o{ order_items : "contains"
    orders ||--o{ order_status_histories : "has_history"
    products ||--o{ product_stock_movements : "tracked_in"
    orders ||--o{ product_stock_movements : "triggers"
    users ||--o{ notifications : "receives"
    orders ||--o{ payments : "has"
```

### Relationships summary

| From | To | Type | FK Column |
|------|-----|------|-----------|
| users | business_profiles | 1:1 | `business_profiles.user_id` |
| business_profiles | business_information | 1:1 | `business_information.business_id` |
| users | orders (buyer) | 1:N | `orders.buyer_id` |
| users | orders (supplier) | 1:N | `orders.supplier_id` |
| users | products | 1:N | `products.supplier_id` |
| categories | products | 1:N | `products.category_id` |
| product_units | products | 1:N | `products.unit_id` |
| products | order_items | 1:N | `order_items.product_code` (nullable) |
| orders | order_items | 1:N | `order_items.order_id` |
| orders | order_status_histories | 1:N | `order_status_histories.order_id` |
| products | product_stock_movements | 1:N | `product_stock_movements.product_code` |
| orders | product_stock_movements | 1:N | `product_stock_movements.order_id` |
| users | notifications | 1:N | `notifications.user_id` |
| orders | payments | 1:N | `payments.order_id` |

---

## 3. Table Specifications

### users (Migration 1001)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | UUID | PK, NOT NULL, DEFAULT gen_random_uuid() | Surrogate key |
| name | VARCHAR(150) | NOT NULL | Display name |
| email | VARCHAR(255) | NOT NULL, UNIQUE | Login identifier |
| phone | VARCHAR(20) | NULLABLE | Contact number |
| password | TEXT | NOT NULL | bcrypt hash |
| role | VARCHAR(20) | NOT NULL, CHECK IN ('owner','supplier') | User role |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | Account status |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Creation time |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | Last update |

**Indexes:**
- PK (id)
- UNIQUE (email)

---

### business_profiles (Migration 1002)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | UUID | PK, NOT NULL, DEFAULT gen_random_uuid() | Surrogate key |
| user_id | UUID | NOT NULL, FK -> users.id | Owner |
| business_name | VARCHAR(200) | NOT NULL | Display name |
| business_description | TEXT | NULLABLE | Long description |
| business_category | VARCHAR(100) | NULLABLE | Category label |
| business_logo_url | TEXT | NULLABLE | Cloudinary URL |
| business_image_url | TEXT | NULLABLE | Cloudinary URL |
| district | VARCHAR(100) | NULLABLE | Location |
| city | VARCHAR(100) | NULLABLE | Location |
| province | VARCHAR(100) | NULLABLE | Location |
| established_date | DATE | NULLABLE | |
| business_email | VARCHAR(255) | NULLABLE | |
| business_phone | VARCHAR(20) | NULLABLE | |
| alternative_phone | VARCHAR(20) | NULLABLE | |
| socialmedia_url | TEXT | NULLABLE | |
| website_url | TEXT | NULLABLE | |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | Visibility |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- FK (user_id)

---

### business_information (Migration 1003)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | UUID | PK, NOT NULL, DEFAULT gen_random_uuid() | Surrogate key |
| business_id | UUID | NOT NULL, FK -> business_profiles.id | **Bug DB-02** |
| business_story | TEXT | NULLABLE | |
| business_field | VARCHAR(200) | NULLABLE | |
| main_products | TEXT | NULLABLE | |
| established_year | INTEGER | NULLABLE | |
| average_monthly_revenue | BIGINT | NULLABLE | |
| employee_count | INTEGER | NULLABLE | |
| business_goals | TEXT | NULLABLE | |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- FK (business_id)

> **Bug DB-02:** The service passes `users.id` where `business_profiles.id` is expected. FK violation at runtime.

---

### categories (Migration 1004)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | INTEGER | PK, NOT NULL, SERIAL | Surrogate key |
| name | VARCHAR(100) | NOT NULL, UNIQUE | Category name |
| description | TEXT | NULLABLE | |
| image_url | TEXT | NULLABLE | |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- UNIQUE (name)

> Note: Global categories (no `supplier_id` FK). `docs/schema/schema.relationship.md` shows a different model.

---

### products (Migration 1006)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| code | VARCHAR(20) | PK, DEFAULT 'PR-' || LPAD(nextval('product_code_seq'), 6, '0') | Natural key (e.g., PR-000001) |
| supplier_id | UUID | NOT NULL, FK -> users.id (ON DELETE RESTRICT) | Owning supplier |
| category_id | BIGINT | NOT NULL, FK -> categories.id (ON DELETE RESTRICT) | |
| unit_id | SMALLINT | NOT NULL, FK -> product_units.id (ON DELETE RESTRICT) | |
| name | VARCHAR(150) | NOT NULL | |
| description | TEXT | NULLABLE | |
| price | BIGINT | NOT NULL, CHECK >= 0 | Unit price (IDR) |
| stock | NUMERIC(12,3) | NOT NULL, DEFAULT 0, CHECK >= 0 | Current stock |
| minimum_order_quantity | NUMERIC(12,3) | NOT NULL, DEFAULT 1, CHECK > 0 | |
| image_url | TEXT | NULLABLE | Cloudinary URL |
| is_available | BOOLEAN | NOT NULL, DEFAULT TRUE | Orderable |
| is_active | BOOLEAN | NOT NULL, DEFAULT TRUE | Visible |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Constraints:**
- UNIQUE (supplier_id, name)

**Indexes:**
- PK (code)
- UNIQUE (supplier_id, name)
- FK (supplier_id)
- FK (category_id)
- FK (unit_id)
- `idx_products_available` ON (category_id, name) WHERE is_active AND is_available

### product_units (Migration 1005)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | SMALLINT | PK, NOT NULL, IDENTITY | Surrogate key |
| name | VARCHAR(50) | NOT NULL, UNIQUE | Full name |
| abbreviation | VARCHAR(15) | NOT NULL, UNIQUE | Short code |
| description | TEXT | NULLABLE | |

**Indexes:**
- PK (id)
- UNIQUE (name)
- UNIQUE (abbreviation)

### orders (Migration 1007)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| order_number | VARCHAR(30) | NOT NULL, UNIQUE, DEFAULT 'PO-' || LPAD(nextval('order_number_seq'), 6, '0') | e.g., PO-000001 |
| buyer_id | UUID | NOT NULL, FK -> users.id (ON DELETE RESTRICT) | |
| supplier_id | UUID | NOT NULL, FK -> users.id (ON DELETE RESTRICT) | |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'pending', CHECK IN ('pending','confirmed','rejected','completed','cancelled') | Fixed by migration 1013 |
| total_price | BIGINT | NOT NULL, DEFAULT 0, CHECK >= 0 | |
| notes | TEXT | NULLABLE | |
| ordered_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| completed_at | TIMESTAMPTZ | NULLABLE | |

**Constraints:**
- CHECK (buyer_id <> supplier_id)
- UNIQUE (id, supplier_id)

**Indexes:**
- PK (id)
- UNIQUE (order_number)
- FK (buyer_id)
- FK (supplier_id)
- `idx_orders_buyer` ON (buyer_id, ordered_at DESC)
- `idx_orders_supplier` ON (supplier_id, ordered_at DESC)
- `idx_orders_status` ON (supplier_id, status)

> **Fixed:** Migration `1013_fix_order_status_constraints` added `'cancelled'` to the `status` CHECK constraint. Rollback removes it.

---

### order_items (Migration 1008)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| order_id | BIGINT | NOT NULL, FK -> orders.id (ON DELETE CASCADE) | |
| product_code | VARCHAR(20) | NULLABLE, FK -> products.code (ON DELETE SET NULL) | NULL when product deleted |
| product_name | VARCHAR(150) | NOT NULL | Snapshot |
| unit_name | VARCHAR(50) | NOT NULL | Snapshot |
| unit_price | BIGINT | NOT NULL, CHECK >= 0 | Snapshot |
| quantity | NUMERIC(12,3) | NOT NULL, CHECK > 0 | |
| subtotal | BIGINT | NOT NULL, CHECK >= 0, CHECK = ROUND(unit_price * quantity) | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Constraints:**
- UNIQUE (order_id, product_code) - allows NULL (multiple NULLs allowed)

**Indexes:**
- PK (id)
- FK (order_id)
- UNIQUE (order_id, product_code)
- `idx_order_items_product` ON (product_code)

---

### order_status_histories (Migration 1010)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| order_id | BIGINT | NOT NULL, FK -> orders.id (ON DELETE CASCADE) | |
| previous_status | VARCHAR(20) | NULLABLE, CHECK (IS NULL OR IN ('pending','confirmed','rejected','completed','cancelled')) | NULL for initial |
| new_status | VARCHAR(20) | NOT NULL, CHECK IN ('pending','confirmed','rejected','completed','cancelled') | |
| changed_by | UUID | NULLABLE, FK -> users.id (ON DELETE SET NULL) | |
| note | TEXT | NULLABLE | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- FK (order_id)
- `idx_order_status_history` ON (order_id, created_at DESC)

---

### product_stock_movements (Migration 1009)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| product_code | VARCHAR(20) | NOT NULL, FK -> products.code (ON DELETE RESTRICT) | |
| movement_type | VARCHAR(20) | NOT NULL, CHECK IN ('initial','restock','adjustment','order','cancellation') | |
| quantity_change | NUMERIC(12,3) | NOT NULL, CHECK != 0 | |
| stock_before | NUMERIC(12,3) | NOT NULL, CHECK >= 0 | |
| stock_after | NUMERIC(12,3) | NOT NULL, CHECK >= 0 | |
| order_id | BIGINT | NULLABLE, FK -> orders.id (ON DELETE SET NULL) | |
| note | TEXT | NULLABLE | |
| created_by | UUID | NULLABLE, FK -> users.id (ON DELETE SET NULL) | |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Constraints:**
- CHECK (stock_after = stock_before + quantity_change)

**Indexes:**
- PK (id)
- FK (product_code)
- FK (order_id)
- `idx_stock_movements_product` ON (product_code, created_at DESC)
- `idx_stock_movements_order` ON (order_id)

---

### notifications (Migration 1011)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| user_id | UUID | NOT NULL, FK -> users.id (ON DELETE CASCADE) | Recipient user |
| title | VARCHAR(100) | NOT NULL | |
| message | VARCHAR(500) | NOT NULL | |
| type | VARCHAR(30) | NOT NULL, CHECK IN ('new_order','order_confirmed','order_rejected','order_completed','order_cancelled','stock_update') | Notification category |
| order_id | BIGINT | NULLABLE, FK -> orders.id (ON DELETE SET NULL) | Related order |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- `idx_notifications_user_created` ON (user_id, created_at DESC)

> Note: `is_read` column does not exist. Notifications are currently written by services (order lifecycle, stock changes) but have no dedicated read/ack endpoint. The `idx_notifications_unread` index in migration 1011 is a duplicate of `idx_notifications_user_created`.

---

### payments (Migration 1012)

| Field | Type | Constraint | Description |
|-------|------|------------|-------------|
| id | BIGINT | PK, NOT NULL, IDENTITY | Surrogate key |
| order_id | BIGINT | NOT NULL, UNIQUE, FK -> orders.id (ON DELETE RESTRICT) | The order this payment belongs to (1:1) |
| amount | BIGINT | NOT NULL, CHECK > 0 | Payment amount in IDR (snapshot of order total) |
| midtrans_order_id | VARCHAR(100) | NOT NULL, UNIQUE | Midtrans order reference |
| snap_token | TEXT | NULLABLE | Snap token for the payment gateway redirect |
| redirect_url | TEXT | NULLABLE | URL the client uses to open the payment page |
| transaction_id | VARCHAR(100) | NULLABLE | Midtrans transaction ID (set on notification) |
| payment_status | VARCHAR(30) | NOT NULL, DEFAULT 'pending', CHECK IN ('pending','paid','rejected','expired') | Payment lifecycle state |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | |

**Indexes:**
- PK (id)
- UNIQUE (midtrans_order_id)
- FK (order_id) — UNIQUE

> **Down migration note:** `1012_create_payment.down.sql` drops a table named `payment` (singular) instead of `payments` (plural). The up migration creates `payments`. Rollback will fail silently.
>
> **Trigger note:** `payments` has an `updated_at` column but **no** `set_updated_at` trigger. The column is updated manually by the application (e.g., in the Midtrans webhook service).

---

## 4. Data Types Conventions

| Use | Type | Notes |
|-----|------|-------|
| Surrogate keys (small tables) | SERIAL (INTEGER) | categories, product_units, order_status_histories, notifications |
| Surrogate keys (large tables) | BIGINT IDENTITY | orders, order_items, product_stock_movements, payments |
| Surrogate keys (UUID-based) | UUID DEFAULT gen_random_uuid() | users, business_profiles, business_information |
| Natural keys | VARCHAR(20) | products.code, orders.order_number |
| Monetary (IDR, no decimals) | INTEGER | products.price |
| Monetary (order totals) | BIGINT | orders.total_price, order_items.subtotal |
| Quantities (with decimals) | DECIMAL(18,3) | products.stock, order_items.quantity, stock movements |
| Timestamps | TIMESTAMP DEFAULT NOW() | All created_at, updated_at |
| URLs | TEXT | Image URLs, social media URLs |
| Long text | TEXT | Descriptions, notes, stories |
| Short text | VARCHAR(n) | Names, labels, codes |
| Booleans | BOOLEAN DEFAULT TRUE/FALSE | Active/available flags |

---

## 5. Integrity Constraints

### Unique constraints

| Table | Column(s) |
|-------|-----------|
| users | email |
| products | code |
| orders | order_number |
| categories | name |
| product_units | abbreviation |
| order_items | (order_id, product_code) |
| payments | midtrans_order_id |

### Check constraints

| Table | Constraint |
|-------|-----------|
| users | role IN ('owner', 'supplier') |
| orders | status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled') |
| products | price >= 0 |
| order_items | quantity > 0 |
| product_stock_movements | movement_type IN ('initial', 'restock', 'adjustment', 'order', 'cancellation') |
| product_stock_movements | quantity_change != 0 |
| product_stock_movements | stock_after >= 0 |
| payments | amount > 0 |
| payments | payment_status IN ('pending', 'paid', 'rejected', 'expired') |

### Foreign keys

All FKs use `ON DELETE NO ACTION` (PostgreSQL default). No cascading deletes. All deletions are soft deletes. Exception: `payments.order_id` uses `ON DELETE RESTRICT` (cannot delete an order that has payments), `order_items.order_id` uses `ON DELETE CASCADE`, and `order_items.product_code` uses `ON DELETE SET NULL`.

---

## 6. Indexing Strategy

### Current indexes

| Table | Index | Type |
|-------|-------|------|
| users | PK (id) | Cluster |
| users | UNIQUE (email) | Unique B-Tree |
| users | `idx_users_role` ON (role) | B-Tree |
| users | `idx_users_district` ON (district) | B-Tree |
| business_profiles | PK (id) | Cluster |
| business_profiles | FK (user_id) | B-Tree |
| business_profiles | `idx_business_profiles_district` ON (district) | B-Tree |
| business_profiles | `idx_business_profiles_category` ON (business_category) | B-Tree |
| business_profiles | `idx_business_profiles_active` ON (is_active) | B-Tree |
| business_profiles | `idx_business_profiles_verified` ON (is_verified) | B-Tree |
| categories | PK (id) | Cluster |
| categories | UNIQUE (name) | Unique B-Tree |
| categories | `idx_categories_active` ON (is_active) | B-Tree |
| products | PK (code) | Cluster |
| products | UNIQUE (supplier_id, name) | Unique B-Tree |
| products | FK (supplier_id) | B-Tree |
| products | FK (category_id) | B-Tree |
| products | FK (unit_id) | B-Tree |
| products | `idx_products_available` ON (category_id, name) WHERE is_active AND is_available | Partial B-Tree |
| product_units | PK (id) | Cluster |
| product_units | UNIQUE (name) | Unique B-Tree |
| product_units | UNIQUE (abbreviation) | Unique B-Tree |
| orders | PK (id) | Cluster |
| orders | UNIQUE (order_number) | Unique B-Tree |
| orders | FK (buyer_id) | B-Tree |
| orders | FK (supplier_id) | B-Tree |
| orders | `idx_orders_buyer` ON (buyer_id, ordered_at DESC) | B-Tree |
| orders | `idx_orders_supplier` ON (supplier_id, ordered_at DESC) | B-Tree |
| orders | `idx_orders_status` ON (supplier_id, status) | B-Tree |
| order_items | PK (id) | Cluster |
| order_items | UNIQUE (order_id, product_code) | Unique B-Tree |
| order_items | FK (order_id) | B-Tree |
| order_items | `idx_order_items_product` ON (product_code) | B-Tree |
| order_status_histories | PK (id) | Cluster |
| order_status_histories | FK (order_id) | B-Tree |
| order_status_histories | `idx_order_status_history` ON (order_id, created_at DESC) | B-Tree |
| product_stock_movements | PK (id) | Cluster |
| product_stock_movements | FK (product_code) | B-Tree |
| product_stock_movements | FK (order_id) | B-Tree |
| product_stock_movements | `idx_stock_movements_product` ON (product_code, created_at DESC) | B-Tree |
| product_stock_movements | `idx_stock_movements_order` ON (order_id) | B-Tree |
| notifications | PK (id) | Cluster |
| notifications | `idx_notifications_user_created` ON (user_id, created_at DESC) | B-Tree |
| notifications | `idx_notifications_unread` ON (user_id, created_at DESC) | B-Tree (duplicate) |
| payments | PK (id) | Cluster |
| payments | UNIQUE (midtrans_order_id) | Unique B-Tree |
| payments | FK (order_id) | B-Tree (also UNIQUE) |

### Recommended additional indexes

| Index | Rationale |
|-------|-----------|
| `orders(status, supplier_id)` | Supplier order listing by status |
| `orders(status, buyer_id)` | Owner order listing by status |
| `products(is_active, is_available, category_id)` | Catalog listing with filters |
| `order_status_histories(order_id, created_at DESC)` | Chronological history |
| `product_stock_movements(product_code, created_at DESC)` | Chronological stock audit |
| `payments(order_id, created_at DESC)` | Most recent payment per order |

---

## 7. Transaction Boundaries

| Operation | Queries | Atomicity |
|-----------|---------|-----------|
| createOrderService | 1 INSERT | Safe |
| createOrderItemsService | 1 batch INSERT | Safe |
| updateOrderStatusService | UPDATE + INSERT (history) | **Not atomic** |
| cancelOrderService | UPDATE + INSERT (history) | **Not atomic** |
| createStockMovementService | SELECT + UPDATE + INSERT | **Not atomic (race condition risk)** |
| createPaymentService | SELECT + INSERT | **Not atomic** |
| handlePaymentNotificationService | UPDATE payment row | Safe (single UPDATE) |

**Recommendation:** Wrap multi-query operations in `BEGIN`/`COMMIT` blocks.

---

## 8. Migration Files

| File | Description |
|------|-------------|
| `901_enable_pgcrypto.up.sql` | Enable pgcrypto extension |
| `901_enable_pgcrypto.down.sql` | Drop pgcrypto extension |
| `902_create_set_updated_at_function.up.sql` | Create set_updated_at trigger function |
| `902_create_set_updated_at_function.down.sql` | Drop set_updated_at function |
| `1001_create_users.up.sql` | Create users table |
| `1001_create_users.down.sql` | Drop users table |
| `1002_create_business_profiles.up.sql` | Create business_profiles |
| `1002_create_business_profiles.down.sql` | Drop business_profiles |
| `1003_create_business_information.up.sql` | Create business_information |
| `1003_create_business_information.down.sql` | Drop business_information |
| `1004_create_categories.up.sql` | Create categories |
| `1004_create_categories.down.sql` | Drop categories |
| `1005_create_product_units.up.sql` | Create product_units |
| `1005_create_product_units.down.sql` | Drop product_units |
| `1006_create_products.up.sql` | Create products + product_code_seq |
| `1006_create_products.down.sql` | Drop products + sequence |
| `1007_create_orders.up.sql` | Create orders + order_number_seq |
| `1007_create_orders.down.sql` | Drop orders + sequence |
| `1008_create_order_items.up.sql` | Create order_items |
| `1008_create_order_items.down.sql` | Drop order_items |
| `1009_create_product_stock_movements.up.sql` | Create product_stock_movements |
| `1009_create_product_stock_movements.down.sql` | Drop product_stock_movements |
| `1010_create_order_status_histories.up.sql` | Create order_status_histories |
| `1010_create_order_status_histories.down.sql` | Drop order_status_histories |
| `1011_create_notifications.up.sql` | Create notifications |
| `1011_create_notificatons.down.sql` | Drop notifications (filename typo: `notificatons`) |
| `1012_create_payment.up.sql` | Create payments table (Midtrans) |
| `1012_create_payment.down.sql` | Drop payments table (bug: drops `payment` not `payments`) |
| `1013_fix_order_status_constraints.up.sql` | Add 'cancelled' to status CHECK constraints |
| `1013_fix_order_status_constraints.down.sql` | Revert status CHECK constraints |

**Execution:**
```bash
npm run migrate:up
npm run migrate:down
```

---

## 9. Known Bugs and Gaps

### DB-01 (Fixed): 'cancelled' status missing from CHECK constraint

**Status:** Fixed by migration `1013_fix_order_status_constraints`.

**Original problem:** `cancelOrderService` sets `status = 'cancelled'` but migration 1007 CHECK constraint only allowed `pending/confirmed/rejected/completed`. Migration 1013 added `'cancelled'` to the `orders.status` and `order_status_histories` CHECK constraints.

### DB-02 (Critical): business_information FK violation

**Service:** `business-information.service.ts`

**Problem:** Passes `users.id` where `business_profiles.id` is expected.

**Fix:** Resolve business profile ID from user ID before insert.

### Gap: No explicit transactions

**Services:** `updateOrderStatusService`, `cancelOrderService`

**Problem:** Multi-query operations not wrapped in BEGIN/COMMIT.

**Fix:** Add transaction wrapping.

### Gap: notifications table has no read endpoint

**Migration:** `1011`

**Problem:** Notifications are written by services (order lifecycle, stock changes) but there is no dedicated read/acknowledge API endpoint. The table does not have an `is_read` column.

**Fix:** Implement `is_read` flag and read endpoints if needed.

### PAY-01 (Low): payments down migration drops wrong table name

**File:** `migrations/1012_create_payment.down.sql`

**Problem:** Contains `DROP TABLE IF EXISTS payment;` but the up migration creates a table named `payments` (plural). Running this down migration will silently drop nothing.

**Fix:** Change to `DROP TABLE IF EXISTS payments;`.

### Gap: payment service not transaction-wrapped

**Service:** `payment.service.ts`

**Problem:** `createPaymentService` performs two separate queries (SELECT existing + INSERT) without an explicit transaction, so two concurrent requests could both create a pending payment.

**Fix:** Wrap in `BEGIN`/`COMMIT` or add a race-safe `INSERT ... ON CONFLICT` pattern.

---

## 10. Backup and Recovery

### Backup strategy

- **Tool:** `pg_dump`
- **Frequency:** Daily (full)
- **Retention:** 30 days daily, 7 days weekly
- **Storage:** Off-server (S3 or equivalent)

### Recovery procedure

1. Stop application
2. Restore from latest backup: `psql -d suplain -f backup.sql`
3. Run pending migrations: `npm run migrate:up`
4. Start application
5. Verify data integrity

### RPO/RTO

- **RPO (Recovery Point Objective):** 24 hours
- **RTO (Recovery Time Objective):** 1 hour

---

*End of database documentation.*
