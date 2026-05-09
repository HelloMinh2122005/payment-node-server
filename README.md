# Payment Server

Simple Node.js payment stub server with PostgreSQL.

## Quick Start

```bash
# Start PostgreSQL
docker compose up -d

# Install dependencies
npm install

# Start server
npm start

# Or with auto-reload
npm run dev

# Stop PostgreSQL
docker compose down

# Stop PostgreSQL and delete database data (wipe everything)
docker compose down -v
```

Server runs on **http://localhost:8080**.

## Environment

All config is in `.env` (committed, this is a stub server):

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | `password` | Database password |
| `DB_NAME` | `nodejs_docker` | Database name |
| `PORT` | `8080` | Server port |
| `CALLBACK_URL` | `http://localhost:3000/payment/callback` | Frontend callback URL |

## Database Schema

**accounts** — `id` (UUID), `name`, `balance` (BIGINT, VND), `created_at`

**transactions** — `id` (UUID), `sender_account`, `receiver_account`, `amount` (BIGINT, VND), `status` (pending/completed/failed), `created_at`

Tables are auto-created on server startup.

## API Reference

### Accounts

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/api/accounts` | `{ name, balance? }` | Create account |
| `GET` | `/api/accounts` | — | List all accounts |
| `GET` | `/api/accounts/:id` | — | Account details |
| `GET` | `/api/accounts/:id/balance` | — | Check balance |
| `GET` | `/api/accounts/:id/transactions` | — | Transaction history |

### Payments

| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| `POST` | `/api/payments` | `{ sender_account, receiver_account, amount }` | Create payment (returns payment link) |
| `GET` | `/api/payments/:id` | — | Payment details |
| `GET` | `/api/payments/:id/confirm` | — | Confirm payment (user opens this link) |

### Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |

## Payment Flow

1. **Create payment** → `POST /api/payments` with sender, receiver, amount
2. Server returns a `payment_link` — frontend renders this as a QR code
3. User scans QR / opens the link → hits `/api/payments/:id/confirm`
4. Server executes the transfer, updates balances, and POSTs result to `CALLBACK_URL`
5. Returns success message

## Example Usage

```bash
# Create accounts
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"name": "Alice", "balance": 1000000}'

curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{"name": "Bob", "balance": 500000}'

# List accounts
curl http://localhost:8080/api/accounts

# Create payment (use actual UUIDs from above)
curl -X POST http://localhost:8080/api/payments \
  -H "Content-Type: application/json" \
  -d '{"sender_account": "<alice-uuid>", "receiver_account": "<bob-uuid>", "amount": 50000}'

# Confirm payment (open the payment_link from the response above)
curl http://localhost:8080/api/payments/<transaction-uuid>/confirm

# Check balances
curl http://localhost:8080/api/accounts/<alice-uuid>/balance
curl http://localhost:8080/api/accounts/<bob-uuid>/balance

# Transaction history
curl http://localhost:8080/api/accounts/<alice-uuid>/transactions
```
