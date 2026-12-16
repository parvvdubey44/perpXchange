# PerpXchange

A next-generation perpetual futures trading platform.

> Currently under active development.

## Overview

PerpXchange is a trading platform focused on perpetual futures, providing fast execution, real-time markets, and robust trading infrastructure.

## Status
Early development.

## Setup

Requires [Bun](https://bun.sh).

```bash
bun install
```

## Database

Copy `packages/db/.env.example` to `packages/db/.env` and set your `DATABASE_URL`. Then run:

```bash
cd packages/db
bunx prisma migrate dev
bunx prisma generate
```

## API

Copy `apps/api/.env.example` to `apps/api/.env` and set your own `JWT_SECRET`. Then:

```bash
cd apps/api
bun run index.ts
```

Routes: `POST /signup`, `POST /signin`, `GET /account`, `GET /asset`, `GET /fills`, `GET /positions/open/:marketId`, `GET /positions/closed/:marketId`.