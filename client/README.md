# SME SaaS Revenue & Product Intelligence Dashboard

Full-stack PERN (PostgreSQL, Express, React, Node.js) analytics dashboard built on a synthetic six-month portfolio dataset (KES, `Africa/Nairobi`). Revenue is calculated from verified M-PESA order records instead of browser analytics events.

## Tech Stack
- **Frontend (`client/`):** React, Vite, Tailwind CSS, shadcn/ui (port `5173`)
- **Backend (`server/`):** Node.js, Express, `pg` (port `5000`)
- **Database:** PostgreSQL 15 in Docker (`project2-postgres`, host port `5433` → container port `5432`)
- **Database Objects (`project2` schema):** `mart_campaign_performance`, `mart_daily_revenue`, `stg_orders`

## How to Run Locally

Make sure **Docker Desktop** is open and showing **Engine running**, then open three terminal windows:

### 1. Start PostgreSQL (Docker)
From the project root:
```powershell
docker compose up -d
docker ps
```
Wait until `project2-postgres` shows as **Up / healthy** on port `5433`.

### 2. Start the Express API
```powershell
cd server
npm install
npm run dev
```
Runs at `http://localhost:5000`. Verify the database connection at `http://localhost:5000/api/health/db`.

### 3. Start the React Dashboard
Create `client/.env` (optional locally—defaults to port `5000`):
```env
VITE_API_URL=http://localhost:5000
```
Then start Vite:
```powershell
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## API Endpoints

| Endpoint | Purpose | Query Params |
| --- | --- | --- |
| `GET /api/health` | Basic server check | — |
| `GET /api/health/db` | Database connection check | — |
| `GET /api/campaigns` | Campaign metrics and totals | `source` (optional) |
| `GET /api/daily-revenue` | Daily verified revenue and AOV | `start`, `end` (`YYYY-MM-DD`, optional) |
| `GET /api/order-health` | Order counts and value by status | `start`, `end` (`YYYY-MM-DD`, optional) |

## Environment Variables
Keep your real values in `.env` files (ignored by Git). By default, `docker-compose.yml` expects:
- `POSTGRES_USER` (default: `p2_user`)
- `POSTGRES_PASSWORD` (set in local `.env`)
- `POSTGRES_DB` (default: `project2_analytics`)
- `HOST_DB_PORT` (default: `5433`)
- `PORT` (optional, default: `5000`)
- `CLIENT_ORIGIN` (optional, default: `http://localhost:5173`)

## Why `mockData.js` Is Still in the Repo
The dashboard **no longer uses mock data**—all tabs fetch live PostgreSQL queries through the Express API (`client/src/api.js` → `server/index.js`).

`mockData.js` is intentionally kept to show the step-by-step build process:
1. Build and verify the React UI and Express routes using predictable mock data first.
2. Swap each endpoint to live parameterized SQL queries against the `project2` schema without breaking the frontend layout.