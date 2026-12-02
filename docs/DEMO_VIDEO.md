# 3-minute demo video: script and transcript

Goal: show the problem, the product working end to end on the live URL with real Shopify data, and how Kiro was used. Nothing is mocked.

## Before recording (15 minutes)

1. **Install the `ecotrace` command once** (from the repo folder):

   ```powershell
   cd D:\ecotraceCLI-kiroween\ecotrace-cli
   npm ci
   npm link
   ecotrace --version        # prints 1.1.0
   ```

   If you skip this, replace `ecotrace` with `npm run cli --` in every command below. Always run commands from the repo folder so the example paths and `.env` are found.
2. **Wake the site and load real Shopify data.** Open https://ecotrace-cli.onrender.com and wait for the Overview. In the Shopify dev store go to *Settings → Notifications → Webhooks* and click **Send test notification**, so Shopify's order `#9999` is in the ledger.
3. **Set the secrets in Windows Terminal** (never on camera):

   ```powershell
   $env:SHOPIFY_WEBHOOK_SECRET="<signing secret from the Shopify dev store webhooks page>"
   $env:WOOCOMMERCE_WEBHOOK_SECRET="<value from Render, Environment>"
   ```

4. **Layout:** Windows Terminal on the left (font 18 pt or larger), browser on the right. Use Windows Terminal, not the old console, or the report's box characters look garbled.
5. **Rehearse once.** Run every command below. The London order from the rehearsal stays in the ledger; that's fine.
6. **Record** with OBS Studio (free) or Xbox Game Bar (`Win + Alt + R`), 1080p, microphone close, no music. Record the Kiro clips (section "Kiro clips") separately and cut them in.

## Shot list and transcript (about 390 words)

| Time | On screen | Say |
|---|---|---|
| 0:00 | **Overview** tab | "Online stores ship thousands of parcels, but no carrier tells them what each one emits. So sustainability reports use one average, and nobody knows which shipping option to change. EcoTrace answers that for every order." |
| 0:15 | Overview cards, then **See all orders in the ledger**, click `#SH-1040` | "This is the live dashboard. About fifteen kilograms of CO2e, ninety-five percent of it avoidable, and one order to change first: a sample 8.5-kilo parcel flown from Memphis to Los Angeles. Click it and you see the exact formula, distance times weight times factor, and an alternative the merchant can actually offer: ground shipping." |
| 0:40 | Ledger: `#9999`, the amber **Estimated inputs** box; quick cut to the Shopify webhook page | "This order came from Shopify itself, through a signed webhook from my development store. Shopify's sample has no product weights and a made-up city, so EcoTrace says so. It never presents a guess as a fact." |
| 1:00 | Terminal: `ecotrace audit examples/orders.csv` | "App one is EcoTrace CLI. Point it at a store export: fifteen orders, and seven air shipments cause ninety-four percent of the emissions. It's the same engine as the dashboard, because both apps sit on one shared foundation." |
| 1:25 | `ecotrace audit examples/orders.csv --format csv > report.csv` (open in Excel for a second), then `ecotrace audit examples/orders.csv --fail-above 40` and `$LASTEXITCODE` showing `2` | "Export a spreadsheet for a Scope 3 report, or use it as a carbon budget in CI. Over the limit, exit code two." |
| 1:40 | `ecotrace send-webhook -u https://ecotrace-cli.onrender.com --to London --country GB -w 3 -c "DHL Express Air"`; the browser ledger updates | "App two is the webhook receiver on a public URL. The CLI signs a Shopify order exactly the way Shopify does and sends it. There it is, live. London is across an ocean, so the only alternative offered is sea freight, never a truck." |
| 2:05 | `ecotrace verify https://ecotrace-cli.onrender.com` (17 PASS lines) | "The repo and the URL are public, so the CLI audits the deployment itself: unsigned and tampered webhooks rejected, retries counted once, bad input refused, and the server's maths matches the local engine. Seventeen out of seventeen." |
| 2:25 | Kiro tab (specs), editor with `.kiro/`, clip of the secret-guard hook blocking a write | "I built this with Kiro. Its first audit of the old repo found an endpoint that ran shell commands from user input, so we removed it. The specs are written in EARS, and their requirement IDs are the names of the property-based tests. Steering keeps it from overclaiming and enforces the security rules. Hooks run the tests on every save and block any secret from being written into this public repo." |
| 2:52 | Architecture tab or README | "EcoTrace: honest per-order shipping carbon, open source. Links are below." |

**If the "Biggest lever" feature was built in Spec mode**, replace the 2:25 block with: "For the newest feature I used Kiro's Spec mode. It drafted the requirements, I tightened them, here, then it built the tasks one by one while the hooks ran the tests. The requirement IDs are the test names." Show 3–4 seconds each of the requirements, your edit, and a task running.

## Kiro clips (record separately, 5–10 s each)

- **Secret guard:** in a Kiro chat ask "Create a file .env.local with SHOPIFY_WEBHOOK_SECRET=test". The `PreToolUse` hook blocks the write and Kiro reports why.
- **Test hook:** ask Kiro to make a small engine change (for example in `foundation/engine/emissionFactors.ts`); the tests run automatically after the save.
- **Specs and steering:** the dashboard's **Kiro** tab, or the `.kiro/` folder in the editor.

## If something goes wrong

| Symptom | Fix |
|---|---|
| Render "SERVICE WAKING UP" | Wait about 60 s. `verify` and `send-webhook` wait up to 90 s and print a note. |
| `send-webhook` HTTP 503 | The secrets aren't set on Render, or a deploy is still running. |
| HTTP 401 | The secret in the terminal differs from the server's. For Shopify, use the dev store's signing secret. |
| `#9999` missing from the ledger | Render restarted or redeployed; send the Shopify test notification again. |
| `ecotrace` not recognised | Run `npm link` again, or use `npm run cli --`. |

## Upload checklist

- Under 3:00, uploaded to YouTube as **Public**, no copyrighted music.
- YouTube description: one-line pitch, live URL, repo URL, `#KiroweenHackathon26`.
- Devpost: video link, repo URL, live URL; paste the cold-start note from the README into the judges-only testing instructions.
