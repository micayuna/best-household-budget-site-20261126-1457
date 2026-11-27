# Hearth — Household Budget Planner

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/micayuna/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/micayuna/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Hearth keeps a whole household's budget in one place: income, spending by
category, monthly budgets, recurring bills, savings goals and six months of
reports — as a static site that runs offline in any browser, on desktop and
on a phone. Every figure is the household's own record, every control works,
and nothing is fetched from the network.

Built for the [make.fun bounty "Make the best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457).

## What it does

- **Dashboard** — income in, spent so far, what's left, savings rate, a
  spending-by-category donut, the biggest budgets, latest activity, and a
  month switcher (June–November 2026).
- **Transactions** — add income or expenses, search, filter by category and
  type, delete, and download everything as CSV.
- **Budgets** — one monthly budget per category with progress bars, over-budget
  flags, and an inline budget editor.
- **Bills** — the household's recurring bills with due dates and mark-paid
  toggles that update the totals at once.
- **Goals** — savings goals with progress bars and one-tap contributions.
- **Reports** — income vs spending bar chart and a month-by-month table for
  the last six months.

Data is stored in the browser's localStorage; nothing leaves the household.

## Run it

```sh
node serve.ts            # serves app/ at http://localhost:8080
```

No build step, no dependencies, no network requests.
