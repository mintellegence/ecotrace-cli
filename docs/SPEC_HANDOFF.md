# Spec session plan: "Biggest lever"

How the next EcoTrace feature is built with Kiro's Spec mode. A new Kiro session starts with no memory of earlier chats; it loads the repo's steering (`product`, `tech`, `structure` always; `emission-engine` and `security` when those files are touched) and the 4 hooks automatically. The prompt below supplies the rest.

## 1. What the session produces

| Evidence | Where |
|---|---|
| A spec drafted by Kiro and edited by the developer | `.kiro/specs/biggest-lever/requirements.md`, `design.md`, `tasks.md` |
| The build, task by task | Commits on `feature/biggest-lever` and a pull request |
| Hooks in action | Tests and type checks after each edit; the security-review prompt if server files change |
| Requirement-traced tests | Property tests named with the new IDs (`R6.1 …`) |
| The feature | "Biggest lever" and "Data to fix" cards plus a drop-a-file area on the Overview; the same line in the CLI report |

## 2. Setup

1. Open the **`ecotrace-cli` folder** as the Kiro workspace and check the Agent Hooks panel lists 4 hooks.
2. In a terminal:

   ```powershell
   cd D:\ecotraceCLI-kiroween\ecotrace-cli
   git checkout main
   git pull
   git checkout -b feature/biggest-lever
   npm ci
   ```

3. Start a screen recording and keep it running through the review steps.

## 3. Start the Spec session

1. Open a **new chat** in Kiro and choose **Spec**. If asked, choose a **Feature** spec, **requirements-first**.
2. Paste the prompt below.
3. Read the drafted `requirements.md` fully before approving.

```
Feature name: biggest-lever

Context: This repo is EcoTrace (Kiroween 2026, Skeleton Crew). foundation/ is the shared engine; apps/ecotrace-cli (App 1, CLI) and apps/ecotrace-web (App 2, Express + React dashboard) are built on it. Read .kiro/steering/*.md and the existing specs in .kiro/specs/carbon-engine and .kiro/specs/signed-webhooks before writing requirements. Continue the requirement numbering from carbon-engine (next is Requirement 6).

Goal: a store owner sees the single change that would save the most shipping CO2e, and what data to fix.

1. Biggest lever: group audited orders by (current transport mode -> best realistic alternative, i.e. alternatives[0]). For each group report order count, current kg CO2e, kg saved, % reduction, and share of the total footprint. Sort by kg saved. The top group is the "biggest lever", phrased for a merchant, e.g. "7 air orders produce 94% of your footprint; offering ground shipping instead saves 38 kg CO2e (93%)."
2. Data to fix: count orders with dataQuality.weightEstimated and with distancePrecision country_centroid or unknown, and say what to change (add product weights in the store; set ECOTRACE_ORIGIN_LAT/LNG; use full city names).
3. Dashboard: a "Biggest lever" card and a "Data to fix" card on the Overview for the live ledger, plus a drop zone where I can drop my own CSV or Shopify/WooCommerce JSON export and see the same cards for that file.
4. CLI: the text report of `ecotrace audit` prints the biggest lever line; `--format json` includes the lever list.

Constraints:
- A dropped file is parsed in the browser only and is never sent to the server. Cap the file size (e.g. 10 MB) and show row errors from the importer instead of failing.
- Put the grouping logic in foundation/ (pure, no I/O) and use it from both apps: same numbers everywhere. Do not duplicate emission maths in the apps.
- No new dependencies.
- Never present an estimate as exact; no claims of certified or GLEC-compliant factors.
- Accessibility per tech.md (keyboard-operable drop zone with a file-input fallback and aria labels).
- Write requirements in EARS with IDs (R6.x). Add fast-check property tests in tests/ that reference those IDs, e.g. savings never exceed current emissions, groups sorted by savings, group order counts sum to the number of orders that have an alternative, shares between 0 and 100.
- Add a task to update README (Overview description) and docs/PROJECT_GUIDE.md if the feature changes what is shown.
```

## 4. Review checklist

Make at least one real edit at each stage and note why.

**Requirements**
- Is every R6.x criterion testable?
- Edge cases: empty ledger, all orders already optimal (no alternatives), a single order, a file with only bad rows.
- Merchant language ("offer ground shipping"), not logistics jargon.
- Tighten something yourself, e.g. "WHEN no order has an alternative THE SYSTEM SHALL say no change is needed", or show at most 3 levers.

**Design**
- Grouping lives in `foundation/` (for example `foundation/engine/insights.ts`) and both apps import it.
- The drop zone uses `importOrders()` and `CarbonCalculator.auditOrder()` in the browser; no new server endpoint. Reject an upload endpoint if proposed: it contradicts "never sent to the server".
- The summary type gains the lever list, so the API, dashboard and CLI share it.

**Tasks**
- Small tasks, tests next to implementation, one task for docs. Mark cosmetic tasks optional.

## 5. Running the tasks

- Run tasks one at a time and read each diff.
- If a hook-run test or type check fails, let Kiro fix it within the task, and keep a screenshot.
- If a task drifts (a new dependency or endpoint), stop it and point back at the requirement.
- Commit after each task or two:

  ```powershell
  git add -A
  git commit -m "biggest-lever: <task title>"
  ```

## 6. Finish and ship

```powershell
npm run check
ecotrace audit examples/orders.csv      # the biggest-lever line appears
npm run dev                             # check the Overview cards; drop examples/orders.csv on the drop zone
git push -u origin feature/biggest-lever
```

Open the pull request (title under about 70 characters so GitHub doesn't cut it), wait for CI, merge, wait for Render's **Deploy live**, then:

```powershell
ecotrace verify https://ecotrace-cli.onrender.com
```

## 7. Notes to capture for the project write-up

- What Kiro drafted that you changed, and why.
- How Spec mode felt compared with chat-driven development.
- Which hook fired and what it caught.
- Whether a property test found a case you hadn't thought of.
- Rough time spent, and anything that surprised you.
