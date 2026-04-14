# Crypto Dashboard

Real-time cryptocurrency dashboard displaying live exchange rates for ETH/USDC, ETH/USDT, and ETH/BTC with live charts, hourly averages, and connection state management.

## Architecture

```
┌─────────────────┐    WebSocket     ┌─────────────────┐     SSE      ┌─────────────────┐
│   Finnhub API   │ ◄──────────────► │  NestJS Backend │ ──────────► │  React Frontend │
│  (Live Trades)  │                  │   Port 3001     │             │   Port 5173     │
└─────────────────┘                  │                 │             │                 │
                                     │  ┌───────────┐  │             │  ┌───────────┐  │
                                     │  │  SQLite   │  │             │  │  Zustand   │  │
                                     │  │  (hourly  │  │             │  │  (state)   │  │
                                     │  │  averages)│  │             │  │           │  │
                                     │  └───────────┘  │             │  └───────────┘  │
                                     └─────────────────┘             └─────────────────┘
```

**Key design decisions:**

- **SSE over WebSockets** for client streaming — simpler protocol, automatic reconnection via `EventSource`, and sufficient for unidirectional data flow (server → client). The backend-to-Finnhub connection uses WebSockets since Finnhub requires it.
- **Monorepo with shared types** — a `@crypto-dashboard/shared-types` package ensures type safety across backend and frontend with zero drift.
- **SQLite for persistence** — lightweight, zero-config, and perfect for hourly average persistence without requiring an external database service.
- **Zustand for state** — minimal boilerplate compared to Redux, built-in selector optimization, and no context provider needed.

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v20+
- [pnpm](https://pnpm.io/) v10+ (`corepack enable`)
- [Finnhub API key](https://finnhub.io/register) (free tier)

### 1. Clone and install

```bash
git clone <repository-url>
cd crypto-dashboard
corepack enable
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and add your Finnhub API key:

```env
FINNHUB_API_KEY=your_api_key_here
BACKEND_PORT=3001
VITE_BACKEND_URL=http://localhost:3001
```

> **Getting a Finnhub API key:** Sign up at [finnhub.io/register](https://finnhub.io/register). The free tier provides real-time crypto data with up to 60 API calls/minute. Copy your API key from the dashboard after registration.

### 3. Run in development

```bash
pnpm dev
```

This starts both backend (port 3001) and frontend (port 5173) concurrently via Turborepo.

Open [http://localhost:5173](http://localhost:5173) to see the dashboard.

## Docker

### Using Docker Compose (recommended)

```bash
# Set your API key
echo "FINNHUB_API_KEY=your_api_key_here" > .env

# Build and run
docker compose up --build

# Or run in detached mode
docker compose up --build -d
```

The dashboard will be available at [http://localhost](http://localhost). The backend API runs internally on port 3001.

### Building individually

```bash
# Backend only
docker build --target backend -t crypto-backend .
docker run -p 3001:3001 -e FINNHUB_API_KEY=your_key crypto-backend

# Frontend only
docker build --target frontend -t crypto-frontend .
docker run -p 80:80 crypto-frontend
```

## Testing

```bash
# All tests
pnpm test              # Unit tests (backend + frontend)
pnpm test:e2e          # E2E tests (Playwright)

# Backend unit tests (Jest)
cd apps/backend && pnpm test

# Frontend unit tests (Vitest)
cd apps/frontend && pnpm test

# E2E tests (Playwright)
cd apps/e2e && pnpm test:e2e
```

**Test coverage:**

| Suite | Framework | Tests |
|-------|-----------|-------|
| Backend unit | Jest | 27 |
| Frontend unit | Vitest | 26 |
| E2E | Playwright | 22 |
| **Total** | | **75** |

## Project Structure

```
crypto-dashboard/
├── apps/
│   ├── backend/                  # NestJS API
│   │   └── src/
│   │       ├── modules/
│   │       │   ├── rates/        # Core module
│   │       │   │   ├── finnhub.service.ts    # WebSocket client + reconnection
│   │       │   │   ├── rates.service.ts      # Rate processing + history
│   │       │   │   ├── sse.service.ts        # SSE broadcast to clients
│   │       │   │   ├── hourly-average.service.ts  # Aggregation + persistence
│   │       │   │   └── rates.controller.ts   # SSE endpoint
│   │       │   └── health/       # Health check endpoint
│   │       └── main.ts
│   ├── frontend/                 # React + Vite
│   │   └── src/
│   │       ├── components/       # Dashboard, PriceCard, Chart, etc.
│   │       ├── hooks/            # useSSE (real-time connection)
│   │       ├── stores/           # Zustand state management
│   │       └── services/         # SSE client with reconnection
│   └── e2e/                      # Playwright E2E tests
├── packages/
│   └── shared-types/             # TypeScript interfaces shared across apps
├── docker-compose.yml
├── Dockerfile                    # Multi-stage (backend + frontend targets)
├── turbo.json                    # Turborepo build orchestration
└── pnpm-workspace.yaml
```

## Real-Time Data Flow

1. **Finnhub WebSocket** → Backend subscribes to `BINANCE:ETHUSDC`, `BINANCE:ETHUSDT`, `BINANCE:ETHBTC`
2. **Rate processing** → Each trade updates in-memory latest price, accumulates into hourly buckets, and appends to price history (capped at 500 points)
3. **SSE broadcast** → Every rate update is pushed to all connected frontend clients as a `rate-update` event
4. **Hourly averages** → Accumulated every 5 minutes into SQLite (`hourly_averages` table) with avg price, high, low, and trade count
5. **Client connection** → On SSE connect, the client receives an `initial-state` event with current rates, last 24h of hourly averages, and Finnhub connection status

## Error Handling & Resilience

- **Finnhub reconnection**: Exponential backoff with jitter (base 1s, max 10 attempts). Status transitions: `connecting → connected → disconnected → reconnecting`
- **SSE reconnection**: Frontend `SSEClient` automatically reconnects on connection loss with configurable retry delay
- **React Error Boundary**: Catches render errors with a recovery UI instead of a white screen
- **Graceful degradation**: Dashboard shows historical data from SQLite even when Finnhub is disconnected. Connection indicators show real-time status for both Finnhub and SSE streams
- **Shutdown hooks**: NestJS `enableShutdownHooks()` persists pending hourly averages before exit

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/rates/stream` | SSE stream (rate updates, hourly averages, connection status) |
| GET | `/api/health` | Health check with Finnhub status and uptime |

## Tech Stack

- **Backend**: NestJS 10, TypeScript, TypeORM, SQLite (better-sqlite3)
- **Frontend**: React 18, TypeScript, Vite 5, Zustand, Lightweight Charts (TradingView)
- **Testing**: Jest (backend), Vitest (frontend), Playwright (E2E)
- **Infrastructure**: Docker, nginx, Turborepo, pnpm workspaces
