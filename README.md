# Mise AI

Mise AI is a polished Next.js prototype for a practical kitchen intelligence assistant. It connects recipe entry, dish costing, expected sales, stock requirements, suggested supplier orders, waste risk and profit advice in one workflow.

## What It Does

- Calculates recipe cost, cost per portion, food-cost percentage and gross profit.
- Forecasts stock required for expected sales.
- Rounds supplier packs up to whole packs and never suggests negative orders.
- Shows order status, waste risk, expected remaining stock and practical chef guidance.
- Provides a print-friendly recipe report.
- Stores the current recipe in local browser storage.
- Includes a one-click plant-based Full English sample dish with labelled sample data.

Financial and stock calculations live in `lib/calculations.ts` and are deterministic. The advice sections are generated from those calculated figures and user-entered data only.

## Run Locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Test

```bash
pnpm test
```

The tests cover core costing, stock, ordering, zero-division protection and demo data.

## Build

```bash
pnpm build
pnpm start
```

## Deploy

Deploy as a standard Next.js application on any platform that supports Next.js. Build with `pnpm build`, then run the production server with `pnpm start`, or connect the repository to your hosting provider and use those same commands.
