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
