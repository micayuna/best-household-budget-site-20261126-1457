# Hearth — Household Budget Planner

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/micayuna/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/micayuna/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Hearth keeps a whole household's budget in one place: income, spending by
category, monthly budgets, recurring bills, savings goals, a month calendar,
accounts, a debt payoff planner and six months of reports — as a static site
that runs offline in any browser, on desktop and on a phone. Every figure is
the household's own record, every control works, and nothing is fetched from
the network.

Built for the [make.fun bounty "Make the best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457).

## What it does

- **Dashboard** — income in, spent so far, what's left, savings rate, a
  spending-by-category donut, the biggest budgets, a day-by-day spending
  trend, who spent what, bills due in the next 7 days, savings-goal rings,
  latest activity, and a month switcher (June–November 2026).
- **Transactions** — add income or expenses (with who spent it), search,
  filter by category, member and type, delete, and download everything as CSV.
- **Budgets** — one monthly budget per category with progress bars, over-budget
  flags, and an inline budget editor. Tap any category for its own detail
  page: six months of bars and every transaction in it.
- **Bills** — the household's recurring bills with due dates and mark-paid
  toggles that update the totals at once, plus a form to add a new bill.
- **Calendar** — every day of the month at a glance: what was spent, what
  came in, which bills fell due. Tap any day for its transactions and bills.
- **Accounts** — where the money sits: the everyday checking balance
  (November's income minus November's spending) and the four savings pots,
  each tied to its savings goal.
- **Debt payoff** — the household's car loan with a payoff calculator:
  change the balance, rate, payment or extra amount and see the debt-free
  month, the interest saved and the payoff curve update at once.
- **Goals** — savings goals with progress rings, the monthly amount needed
  to reach each one by its due month, one-tap contributions, and a form to
  start a new goal.
- **Planner** — the 50/30/20 split as sliders: set the household's own
  needs/wants/savings plan and see it measured against November's real
  spending, with a verdict.
- **Subscriptions** — every digital subscription with its monthly cost,
  pause/resume toggles, yearly total, and a form to add one.
- **Reports** — income vs spending bar chart, a month-by-month table for
  the last six months, and a six-month total per category against budget.

Data is stored in the browser's localStorage; nothing leaves the household.

## Run it

```sh
node serve.ts            # serves app/ at http://localhost:8080
```

No build step, no dependencies, no network requests.
