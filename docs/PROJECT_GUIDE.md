# EcoTrace: project guide

**Repo:** https://github.com/mintellegence/ecotrace-cli · **Live demo:** https://ecotrace-cli.onrender.com · **Kiroween 2026, Skeleton Crew**

## 1. What it is

EcoTrace gives small and mid-size online stores a **CO2e figure for every shipped order**, says **how reliable that figure is**, and points to the **orders where changing the shipping service saves the most**.

One shared engine (`foundation/`) with two apps built on it:

| | App | Purpose |
|---|---|---|
| 1 | **EcoTrace CLI** (`apps/ecotrace-cli`) | Audit a store export from the terminal, produce CSV/JSON reports, act as a carbon budget in CI, and test a live deployment (`send-webhook`, `verify`). |
| 2 | **EcoTrace Web** (`apps/ecotrace-web`) | A public webhook receiver for Shopify and WooCommerce, plus a live dashboard. |

## 2. The problem

- Shipping is often a small store's largest Scope 3 emission, but **carriers don't report CO2e per order**.
- Sustainability reports therefore use one average, and **nobody can say which shipping option to change**.
- Existing tools either need an enterprise contract or print a number without saying that the weight or address was guessed.

**Users**

- **Store owner / ops lead:** which shipping options to offer or default to.
- **Sustainability lead:** per-order Scope 3 transport numbers, with estimates marked.
- **Developer:** wires webhooks, runs the CLI in CI, builds new apps on `foundation/`.

## 3. How it works

```
Shopify / WooCommerce webhook ──(HMAC verified)──┐
CSV or JSON order export ────────────────────────┼─> normalize to one order shape
                                                 │
                                                 v
          E = distance_km × weight_kg / 1000 × factor (kg CO2e per tonne-km)
                                                 │
        ┌──────────────────┬─────────────────────┼───────────────────────┐
        v                  v                     v                       v
   grade A–F      realistic alternatives    dataQuality flags      reports / dashboard
                  (overland vs ocean)       (estimated weight,
                                             coarse location)
```

- **Distance:** great-circle distance from the warehouse to the customer, times a routing factor (air 1.10, road/rail 1.20, sea 1.35). Works offline; no maps API.
- **Mode:** inferred from the shipping service name with whole-word matching ("UPS Next Day Air" → air, "FedEx Ground" → truck). "Seattle Ground" is not read as sea freight.
- **Honest data:** if the store sent no product weight or the city isn't recognised, the result says so (`weightEstimated`, `distancePrecision`).
- **Actionable advice:** only modes a merchant can choose for that route. No container ships Memphis → Chicago, no trucks to London.
- **Security:** HMAC-signed webhooks that fail closed, optional read/admin tokens, rate limits, 1 MB body limit, strict CSP, no shell or git endpoints, no customer names, emails or addresses stored, CSV exports protected against formula injection. See [SECURITY.md](../SECURITY.md).
- **Same numbers everywhere:** CLI, dashboard and API all call `foundation/`; `verify` checks the live server's maths against the local engine.

## 4. Repository layout

```
.kiro/               specs (EARS), steering, hooks, custom agent
foundation/          shared engine, adapters, importers, validation (no app code)
apps/ecotrace-cli/   App 1: terminal tool
apps/ecotrace-web/   App 2: webhook receiver + dashboard
tests/               unit, property-based and HTTP security tests
examples/            sample CSV and Shopify JSON
docs/                this guide, live-data guide, Spec mode plan
```

## 5. Status

**Working and verified**

- Live on Render in demo mode; `ecotrace verify` against the live site passes 17 of 17 checks.
- A Shopify-signed `orders/create` webhook from a Shopify development store was received, audited and flagged as estimated.
- CI on every pull request: type check, tests, build, `npm audit`, CLI smoke test.

**Known limitations**

- Emission factors are representative per-mode values for comparison, not a certified methodology.
- The city table covers about 40 hubs; other cities fall back to the country centre and are flagged.
- One warehouse origin per deployment (`ECOTRACE_ORIGIN_*`).
- The public demo keeps data in memory; it resets when the free Render instance sleeps or redeploys. The first visit after sleep takes 30–60 s.

**Planned:** "Biggest lever" insights and drop-your-own-file on the dashboard, built with Kiro Spec mode ([SPEC_HANDOFF.md](./SPEC_HANDOFF.md)).

## 6. Running it

### 6.1 Prerequisites

- Node.js 20.12 or newer, Git. On Windows use **Windows Terminal**, otherwise the report's box characters look garbled.

```powershell
git clone https://github.com/mintellegence/ecotrace-cli.git
cd ecotrace-cli
npm ci
npm link                  # optional: installs the `ecotrace` command
copy .env.example .env    # optional: demo mode and the default Memphis warehouse
```

Without `npm link`, use `npm run cli -- <command>` wherever this guide says `ecotrace <command>`. Run commands from the repo folder so example paths and `.env` are found. `npm unlink -g ecotrace-kiroween` removes the command again.

### 6.2 Dashboard: live

Open https://ecotrace-cli.onrender.com (wait up to 60 s if it was asleep).

| Tab | Use |
|---|---|
| **Overview** | Footprint, avoidable emissions, orders with estimated inputs, the order to change first. |
| **CLI Terminal** | Browser sandbox of the CLI (whitelisted commands, never a shell). Try `calculate -d 1200 -w 4.2 -c "UPS Next Day Air"`. |
| **Webhook Normalizer** | Paste a Shopify, WooCommerce or generic payload; see it normalized and audited (public sandbox, not the signed webhook). |
| **Carbon Ledger** | Every order. Click a row for the formula, data-quality warnings and alternatives. Export CSV, Refresh, and (demo only) reset. |
| **Kiro Agent** | The real `/.kiro` files; **Run audit over ledger** prints the report. |
| **Architecture / Docs** | Structure and quick-start commands. |

### 6.3 Dashboard: local

```powershell
npm run dev               # http://127.0.0.1:3000, hot reload, demo data
```

Production-like:

```powershell
npm run build
$env:NODE_ENV="production"; $env:ECOTRACE_DEMO_MODE="true"; npm start
```

To receive webhooks locally, set `SHOPIFY_WEBHOOK_SECRET` and `WOOCOMMERCE_WEBHOOK_SECRET` in `.env` (any values), restart, and set the same values in the terminal you run the CLI from.

### 6.4 CLI

| Command | Example | Result |
|---|---|---|
| `calculate` (`calc`) | `ecotrace calc -d 1200 -w 4.2 -c "UPS Next Day Air"` | 3.034 kg CO2e; ground saves 2.62 kg (86%) |
| `audit` | `ecotrace audit examples/orders.csv` | 15 orders, 43.54 kg CO2e, top emitters, 1 estimated input |
| `audit --format csv` | `ecotrace audit examples/orders.csv --format csv > report.csv` | One row per order, with estimate columns |
| `audit --format json` | `ecotrace audit examples/shopify-orders.json --format json` | Full results for scripts |
| `audit --fail-above` | `ecotrace audit examples/orders.csv --fail-above 40` | Exit code **2** when over budget |
| `send-webhook` | `ecotrace send-webhook -u https://ecotrace-cli.onrender.com --to London --country GB -w 3 -c "DHL Express Air"` | A correctly signed Shopify order (≈13.96 kg, grade F, sea-freight alternative) |
| `verify` | `ecotrace verify https://ecotrace-cli.onrender.com` | 17 live checks |
| `test-webhook` | `ecotrace test-webhook -p woocommerce` | Normalizes a sample payload locally |
| `kiro` | `ecotrace kiro specs` | Lists the Kiro specs, steering, hooks and agent |
| `init` | `ecotrace init` | Writes `ecotrace.config.json` |

Exit codes: `0` ok, `1` error, `2` carbon budget exceeded.

`send-webhook` and `verify` read secrets from environment variables only (never flags):

```powershell
$env:SHOPIFY_WEBHOOK_SECRET="<server's Shopify secret>"
$env:WOOCOMMERCE_WEBHOOK_SECRET="<server's WooCommerce secret>"
```

Without them, `verify` still runs and marks the signed checks as SKIP.

### 6.5 Checks

```powershell
npm run lint     # TypeScript
npm test         # unit + property-based + HTTP security tests
npm run check    # lint + tests + build (what CI runs)
```

### 6.6 Environment variables

| Variable | Purpose |
|---|---|
| `ECOTRACE_DEMO_MODE` | `true`: sample data, resettable, in memory |
| `SHOPIFY_WEBHOOK_SECRET`, `WOOCOMMERCE_WEBHOOK_SECRET` | Webhook signing secrets; without them webhooks return 503 |
| `ECOTRACE_READ_TOKEN`, `ECOTRACE_ADMIN_TOKEN` | Protect the ledger / allow reset outside demo mode |
| `ECOTRACE_ORIGIN_CITY`, `_COUNTRY`, `_LAT`, `_LNG` | Warehouse location |
| `ECOTRACE_LEDGER_FILE` | Where the real (non-demo) ledger is saved |
| `ECOTRACE_URL` | Default server for `send-webhook` / `verify` |

## 7. More

- Real store data: [LIVE_DATA.md](./LIVE_DATA.md)
- Security model: [SECURITY.md](../SECURITY.md)
- How Kiro was used: [`/.kiro`](../.kiro) and the [README](../README.md#built-with-kiro); next feature plan: [SPEC_HANDOFF.md](./SPEC_HANDOFF.md)
