# Baba Pustak Bhandar

Local development uses two services: the Vinext storefront and a Go API backed by PostgreSQL.

## Prerequisites

- Node.js 22.13 or newer and npm
- Go (version specified by [`stationery-api/go.mod`](stationery-api/go.mod))
- PostgreSQL

## Run locally

### 1. Start PostgreSQL and prepare the database

Make sure your local PostgreSQL server is running, then create the development database:

```bash
createdb baba_pustak_bhandar
```

If your PostgreSQL username, password, host, or port differ from the defaults, update `DATABASE_URL` in `stationery-api/.env` in the next step.

### 2. Configure and start the API

In a terminal from the repository root:

```bash
cp stationery-api/.env.example stationery-api/.env
```

Edit `stationery-api/.env` if needed. Apply the migrations in order:

```bash
psql "postgres://postgres:postgres@localhost:5432/baba_pustak_bhandar?sslmode=disable" -f stationery-api/migrations/001_initial.sql
psql "postgres://postgres:postgres@localhost:5432/baba_pustak_bhandar?sslmode=disable" -f stationery-api/migrations/002_demo_seed.sql
psql "postgres://postgres:postgres@localhost:5432/baba_pustak_bhandar?sslmode=disable" -f stationery-api/migrations/003_add_product_discount_percent.sql
psql "postgres://postgres:postgres@localhost:5432/baba_pustak_bhandar?sslmode=disable" -f stationery-api/migrations/004_store_settings.sql
```

Use a connection string matching your local PostgreSQL credentials if you changed `DATABASE_URL`. Then start the API:

```bash
cd stationery-api
set -a; source .env; set +a
go run ./cmd/server
```

The API listens on `http://localhost:8080`. Check it at `http://localhost:8080/healthz`.
The demo admin account seeded by migration `002_demo_seed.sql` is `admin@bpb.local` with password `admin1234`.

### 3. Configure and start the storefront

In a second terminal from the repository root:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. The example environment points the storefront to the local API at `http://localhost:8080`.

Open the standalone admin page at `http://localhost:3000/admin`. For the local demo database, sign in with `admin@bpb.local` / `admin1234`. The admin can manage products, inventory, categories, orders, and store contact details; those changes are saved through the API.

Stop either service with `Ctrl+C` in its terminal. Keep PostgreSQL running while using the API.

## Useful commands

Run these from the repository root:

```bash
npm run build  # build the storefront
npm run lint   # lint the storefront
```

Run Go commands from `stationery-api/`, for example `go test ./...`.
