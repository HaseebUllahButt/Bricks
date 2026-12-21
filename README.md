# Munshi

Munshi keeps daily records for a brick kiln. Track attendance, wages, fuel and sales alongside the number of bricks at each stage of production.

## Run locally

Use Node.js 22 and npm.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Munshi stores records in the current browser through RxDB and IndexedDB. Clearing site data can erase your records.

## Try a wage calculation

1. Open [Workers](http://localhost:3000/workers) and add a test worker. Select **Pathera (Molding)**.
2. Set the molding rate to **PKR 800** per thousand bricks.
3. Open [Production](http://localhost:3000/production). Select **Pathair**, choose the worker and record **1,500** bricks.
4. Check the worker’s **Khata** (account ledger) for **PKR 1,200** in earnings. Check the dashboard for the new stock.

## Follow the stock

**Pathair** adds newly molded bricks. **Bharai** records bricks loaded into a chamber. **Nikasi** records the fired output by grade. **Kharaba** tracks losses.

See the [production form](src/app/production/page.tsx), [dashboard totals](src/app/page.tsx) and [database schemas](src/lib/schemas.ts).
