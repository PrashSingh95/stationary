# BABA PUSTAK BHANDAR API

Phase 2A backend foundation for the stationery shop.

## Setup

1. Create a PostgreSQL database named `baba_pustak_bhandar`.
2. Copy `.env.example` to `.env` and update values.
3. Apply migrations `001_initial.sql` through `004_store_settings.sql` in order.
4. Start the API:

```bash
go run ./cmd/server
```

The demo seed account is `admin@bpb.local` / `admin1234`. New registrations are
customer accounts. To grant admin access to an account, set its role directly
in PostgreSQL after verifying the account owner:

```sql
update users set role = 'admin' where email = 'owner@example.com';
```

## Implemented endpoints

- `GET /healthz`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/settings`
- `GET /api/v1/categories`
- `GET /api/v1/categories/{slug}`
- `GET /api/v1/categories/{slug}/products`
- `GET /api/v1/products`
- `GET /api/v1/products/{slug}`
- `GET /api/v1/cart`
- `POST /api/v1/cart/items`
- `PATCH /api/v1/cart/items/{id}`
- `DELETE /api/v1/cart/items/{id}`
- `DELETE /api/v1/cart`
- `GET /api/v1/addresses`
- `POST /api/v1/addresses`
- `PATCH /api/v1/addresses/{id}`
- `DELETE /api/v1/addresses/{id}`
- `POST /api/v1/orders`
- `GET /api/v1/orders`
- `GET /api/v1/orders/{id}`
- `POST /api/v1/orders/{id}/cancel`
- `GET /api/v1/admin/orders`
- `PATCH /api/v1/admin/orders/{id}/status`
- `POST /api/v1/admin/products`
- `PATCH /api/v1/admin/products/{id}`
- `DELETE /api/v1/admin/products/{id}`
- `GET /api/v1/admin/inventory`
- `POST /api/v1/admin/categories`
- `PATCH /api/v1/admin/categories/{slug}`
- `DELETE /api/v1/admin/categories/{slug}`
- `PATCH /api/v1/admin/settings`
