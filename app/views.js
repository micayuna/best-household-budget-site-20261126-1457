// Hearth — the main views: dashboard, transactions, budgets, bills,
// goals and reports. One job: turn the household record into HTML.
// Shared bits (month switcher, add form, budget bars) live here too.
function monthSwitcher() {
  const i = monthIndex(state.month);
  return '<div class="toolbar" style="margin-bottom:0">' +
    '<button class="secondary small" data-action="prev-month" ' + (i === 0 ? "disabled" : "") + '>← ' + (i > 0 ? monthLabel(MONTHS[i - 1]).split(" ")[0] : "") + '</button>' +
    '<strong>' + monthLabel(state.month) + '</strong>' +
    '<button class="secondary small" data-action="next-month" ' + (i === MONTHS.length - 1 ? "disabled" : "") + '>' + (i < MONTHS.length - 1 ? monthLabel(MONTHS[i + 1]).split(" ")[0] : "") + ' →</button>' +
    '</div>';
}

function addForm() {
  const cats = state.categories.filter(function (c) { return c.id !== "income"; });
  const options = cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join("");
  const members = state.members.map(function (m) { return '<option value="' + esc(m) + '">' + esc(m) + '</option>'; }).join("");
  return '<form class="inline" id="add-form">' +
    '<div class="field">Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
    '<div class="field">Amount $<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" style="width:110px"></div>' +
    '<div class="field">Category<select name="category">' + options + '</select></div>' +
    '<div class="field">Who<select name="who">' + members + '</select></div>' +
    '<div class="field">Date<input name="date" type="date" value="2026-11-27" required></div>' +
    '<div class="field" style="flex:1;min-width:180px">Note<input name="note" type="text" maxlength="80" required placeholder="What was it for?"></div>' +
    '<button type="submit">Add to the budget</button></form>';
}

function budgetBar(cat, spent) {
  const pct = cat.budget > 0 ? Math.min(Math.round(spent / cat.budget * 100), 100) : 0;
  const over = cat.budget > 0 && spent > cat.budget;
  const left = cat.budget - spent;
  return '<div class="budget-item"><div class="bar-row"><span class="left"><span class="dot" style="background:' + cat.color + '"></span><strong>' + esc(cat.name) + '</strong></span>' +
    '<span class="money">' + money(spent) + ' of ' + money(cat.budget) + '</span></div>' +
    '<div class="bar"><span style="width:' + pct + '%;background:' + (over ? "#c94f6d" : cat.color) + '"></span></div>' +
    '<div class="bar-row"><span class="muted">' + pct + '% used</span>' +
    (over
      ? '<span class="over">' + money(-left) + ' over budget</span>'
      : '<span class="muted">' + money(left) + ' left</span>') +
    '</div></div>';
}

function txRow(t, withDelete) {
  const cat = catById(t.category);
  return '<tr><td>' + t.date.slice(5) + '</td><td>' + esc(t.note) + '</td><td><span class="tag' + (t.type === "income" ? " income" : "") + '">' + esc(cat.name) + '</span></td>' +
    '<td>' + esc(t.who || "—") + '</td>' +
    '<td class="num money ' + (t.type === "income" ? "pos" : "neg") + '">' + (t.type === "income" ? "+" : "−") + money(t.amount) + '</td>' +
    (withDelete ? '<td class="num"><button class="danger" data-action="delete-tx" data-id="' + t.id + '">Delete</button></td>' : '') + '</tr>';
}

// ---------- dashboard ----------
function viewDashboard() {
  const sums = monthSums(state.month);
  const left = sums.income - sums.spent;
  const saved = spentByCategory(state.month).savings || 0;
  const rate = sums.income > 0 ? Math.round(saved / sums.income * 100) : 0;
  const spending = spentByCategory(state.month);
  const topCats = state.categories.filter(function (c) { return c.id !== "income" && c.id !== "savings"; });
  const daysIn = new Date(2026, 11, 0).getDate();
  const dayNow = state.month === "2026-11" ? 27 : daysIn;
  const dailyAvg = sums.spent / dayNow;
  const projected = sums.spent + dailyAvg * (daysIn - dayNow);
  const onTrack = projected <= sums.income;
  const recent = txInMonth(state.month).slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 6);
  const rows = recent.map(function (t) { return txRow(t, false); }).join("");
  const topBars = topCats
    .map(function (c) { return { c: c, spent: spending[c.id] || 0 }; })
    .sort(function (a, b) { return b.spent - a.spent; })
    .slice(0, 4)
    .map(function (x) { return budgetBar(x.c, x.spent); }).join("");
  // Who spent what, this month.
  const byMember = spentByMember(state.month);
  const memberTotal = Object.keys(byMember).reduce(function (s, k) { return s + byMember[k]; }, 0);
  const memberRows = state.members.map(function (m) {
    const amt = byMember[m] || 0;
    const pct = memberTotal > 0 ? Math.round(amt / memberTotal * 100) : 0;
    return '<div class="budget-item"><div class="bar-row"><span class="left"><strong>' + esc(m) + '</strong></span><span class="money">' + money(amt) + '</span></div>' +
      '<div class="bar"><span style="width:' + pct + '%;background:#1d4d3b"></span></div>' +
      '<div class="bar-row"><span class="muted">' + pct + '% of household spending</span><span class="muted">' + (m === "Maya" ? "teacher" : m === "Daniel" ? "engineer" : "at school") + '</span></div></div>';
  }).join("");
  // Bills coming up in the next 7 days.
  const soon = upcomingBills(7);
  const soonList = soon.length
    ? soon.map(function (b) { return '<li><strong>' + esc(b.name) + '</strong> · ' + money(b.amount) + ' · due Nov ' + b.day + '</li>'; }).join("")
    : '<li>Nothing due in the next 7 days — every bill is paid or further out.</li>';
  const subs = subTotals();
  const goalRings = state.goals.slice(0, 3).map(function (g) {
    const pct = Math.min(Math.round(g.saved / g.target * 100), 100);
    return '<div class="goal-mini">' + ringSVG(pct, 74, "#d9a441") +
      '<div><strong>' + esc(g.name) + '</strong><div class="muted">' + money(g.saved) + ' of ' + money(g.target) + '</div></div></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Good evening, Alvarez household</h1>' +
    '<p>Here is where the money stands for ' + monthLabel(state.month) + ' — what came in, what went out, and what is left for the rest of the month.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="insight"><strong>' + (onTrack ? "On track." : "Heads up.") + '</strong> At the current daily pace of ' + money(dailyAvg) + ' a day, ' + monthLabel(state.month).split(" ")[0] +
    ' is projected to end at ' + money(projected) + ' spent — ' + (onTrack ? 'inside the ' + money(sums.income) + ' that came in.' : 'more than the ' + money(sums.income) + ' that came in, so something has to give.') + '</div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat good"><div class="label">Income in</div><div class="value money">' + money(sums.income) + '</div><div class="sub">2 salaries + freelance + interest</div></div>' +
    '<div class="card stat warn"><div class="label">Spent so far</div><div class="value money">' + money(sums.spent) + '</div><div class="sub">' + money(dailyAvg) + ' a day on average</div></div>' +
    '<div class="card stat accent"><div class="label">Left to spend</div><div class="value money">' + money(left) + '</div><div class="sub">Savings rate ' + rate + '% · ' + money(saved) + ' moved to savings</div></div>' +
    '</div>' +
    '<div class="grid grid-main" style="margin-bottom:18px">' +
    '<div class="card"><h2>Where the money went</h2><p>Spending by category, ' + monthLabel(state.month) + '.</p>' + donutSVG(spending, 220) + '</div>' +
    '<div class="card"><h2>Biggest budgets</h2><p>The four largest spends against their monthly budgets.</p>' + topBars + '<p style="margin-top:14px"><a href="#/budgets">See all budgets →</a></p></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Spending day by day</h2><p>Every day of ' + monthLabel(state.month) + ' — the orange dashed line is the daily average.</p>' + trendSVG(state.month) + '</div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card"><h2>Who spent what</h2><p>November spending by household member.</p>' + memberRows + '</div>' +
    '<div class="card"><h2>Due in the next 7 days</h2><p>Bills that still need paying before Nov 30.</p><ul class="plain">' + soonList + '</ul><p><a href="#/bills">All bills →</a> · <a href="#/calendar">See the whole month →</a></p></div>' +
    '<div class="card"><h2>Savings goals</h2><p>How far along the household is.</p>' + goalRings + '<p><a href="#/goals">All goals →</a> · <a href="#/planner">Plan the split →</a> · <a href="#/accounts">Where the money sits →</a></p></div>' +
    '</div>' +
    '<div class="grid grid-2">' +
    '<div class="card"><h2>Latest activity</h2><p>The most recent money in and out.</p>' +
    (rows ? '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Who</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table><p style="margin-top:12px"><a href="#/transactions">All transactions →</a></p>'
      : '<p class="muted">No day-by-day records for this month yet — detailed records start in November 2026. See <a href="#/reports">Reports</a> for the monthly totals.</p>') +
    '</div>' +
    '<div class="card"><h2>Add something</h2><p>Log a spend or a bit of income the moment it happens.</p>' + addForm() + '<p class="muted" style="margin-top:12px">Saved in this browser only — nothing leaves the household. Subscriptions cost ' + money(subs.monthly) + ' a month (' + money(subs.yearly) + ' a year) — <a href="#/subscriptions">review them →</a></p></div>' +
    '</div>';
}

// ---------- transactions ----------
function viewTransactions() {
  const sums = monthSums(state.month);
  const txs = txInMonth(state.month).slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id.localeCompare(a.id); });
  const filter = state.txFilter || { q: "", cat: "all", type: "all", who: "all" };
  const shown = txs.filter(function (t) {
    if (filter.cat !== "all" && t.category !== filter.cat) return false;
    if (filter.type !== "all" && t.type !== filter.type) return false;
    if (filter.who !== "all" && (t.who || "") !== filter.who) return false;
    if (filter.q && t.note.toLowerCase().indexOf(filter.q.toLowerCase()) < 0) return false;
    return true;
  });
  const rows = shown.map(function (t) { return txRow(t, true); }).join("");
  const catOptions = '<option value="all">All categories</option>' + state.categories.map(function (c) {
    return '<option value="' + c.id + '"' + (filter.cat === c.id ? " selected" : "") + '>' + esc(c.name) + '</option>';
  }).join("");
  const whoOptions = '<option value="all">Everyone</option>' + state.members.map(function (m) {
    return '<option value="' + esc(m) + '"' + (filter.who === m ? " selected" : "") + '>' + esc(m) + '</option>';
  }).join("");
  return '<div class="page-head"><div><h1>Transactions</h1><p>Every dollar in and out for ' + monthLabel(state.month) + ' — ' + txs.length + ' records, ' + money(sums.income) + ' in and ' + money(sums.spent) + ' out.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Add a transaction</h2>' + addForm() + '</div>' +
    '<div class="card"><h2>All transactions</h2>' +
    '<div class="toolbar"><label class="field">Search <input type="search" id="tx-q" placeholder="e.g. GreenMart" value="' + esc(filter.q) + '"></label>' +
    '<label class="field">Category <select id="tx-cat">' + catOptions + '</select></label>' +
    '<label class="field">Who <select id="tx-who">' + whoOptions + '</select></label>' +
    '<label class="field">Type <select id="tx-type"><option value="all"' + (filter.type === "all" ? " selected" : "") + '>All</option><option value="income"' + (filter.type === "income" ? " selected" : "") + '>Income</option><option value="expense"' + (filter.type === "expense" ? " selected" : "") + '>Expense</option></select></label>' +
    '<button class="secondary small" data-action="export-csv">Download CSV</button></div>' +
    (txs.length === 0
      ? '<p class="muted">No day-by-day records for ' + monthLabel(state.month) + ' — detailed records start in November 2026. Monthly totals: ' + money(sums.income) + ' in, ' + money(sums.spent) + ' out. See <a href="#/reports">Reports</a>.</p>'
      : (shown.length === 0
        ? '<p class="muted">Nothing matches those filters. <button class="secondary small" data-action="clear-filters">Clear filters</button></p>'
        : '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Who</th><th class="num">Amount</th><th class="num"> </th></tr></thead><tbody>' + rows + '</tbody></table>')) +
    '</div>';
}

// ---------- budgets ----------
function viewBudgets() {
  const spending = spentByCategory(state.month);
  const items = state.categories.filter(function (c) { return c.id !== "income"; }).map(function (c) {
    const spent = spending[c.id] || 0;
    return '<div class="budget-item"><div class="bar-row"><span class="left"><span class="dot" style="background:' + c.color + '"></span><strong><a href="#/category/' + c.id + '">' + esc(c.name) + '</a></strong></span>' +
      '<span class="money">' + money(spent) + ' of ' + money(c.budget) + '</span></div>' +
      '<div class="bar"><span style="width:' + (c.budget > 0 ? Math.min(Math.round(spent / c.budget * 100), 100) : 0) + '%;background:' + (spent > c.budget ? "#c94f6d" : c.color) + '"></span></div>' +
      '<div class="bar-row"><span class="muted">' + (c.budget > 0 ? Math.round(spent / c.budget * 100) + '% used' : 'no budget set') + '</span>' +
      '<span>' + (spent > c.budget ? '<span class="over">' + money(spent - c.budget) + ' over</span>' : '<span class="muted">' + money(c.budget - spent) + ' left</span>') +
      ' · <button class="danger" data-action="edit-budget" data-id="' + c.id + '">Change budget</button></span></div></div>';
  }).join("");
  const totalBudget = state.categories.reduce(function (s, c) { return s + (c.id === "income" ? 0 : c.budget); }, 0);
  const totalSpent = Object.keys(spending).reduce(function (s, k) { return s + (spending[k] || 0); }, 0);
  const over = state.categories.filter(function (c) { return c.id !== "income" && (spending[c.id] || 0) > c.budget; });
  return '<div class="page-head"><div><h1>Budgets</h1><p>One monthly budget per category for ' + monthLabel(state.month) + '. ' + money(totalSpent) + ' spent against ' + money(totalBudget) + ' budgeted. Tap a category name to see its detail.</p></div>' + monthSwitcher() + '</div>' +
    (over.length
      ? '<div class="insight"><strong>' + over.length + (over.length === 1 ? ' category is' : ' categories are') + ' over budget:</strong> ' + over.map(function (c) { return esc(c.name) + ' (' + money((spending[c.id] || 0) - c.budget) + ' over)'; }).join(", ") + '. Nothing else is close to its limit.</div>'
      : '<div class="insight"><strong>All inside the lines.</strong> No category is over budget in ' + monthLabel(state.month) + '.</div>') +
    '<div class="card">' + items + '</div>';
}

// ---------- bills ----------
function viewBills() {
  const paidTotal = state.bills.filter(function (b) { return b.paid; }).reduce(function (s, b) { return s + b.amount; }, 0);
  const unpaid = state.bills.filter(function (b) { return !b.paid; });
  const unpaidTotal = unpaid.reduce(function (s, b) { return s + b.amount; }, 0);
  const rows = state.bills.slice().sort(function (a, b) { return a.day - b.day; }).map(function (b) {
    const cat = catById(b.category);
    return '<div class="bill-row"><div><strong>' + esc(b.name) + '</strong> <span class="tag">' + esc(cat.name) + '</span><div class="when">Due ' + monthLabel(state.month).split(" ")[0] + ' ' + b.day + ' · every month</div></div>' +
      '<div style="text-align:right"><div class="money"><strong>' + money(b.amount) + '</strong></div>' +
      (b.paid
        ? '<span class="paid">✓ Paid</span> <button class="danger" data-action="toggle-bill" data-id="' + b.id + '">Mark unpaid</button>'
        : '<span class="due">Due</span> <button class="small" data-action="toggle-bill" data-id="' + b.id + '">Mark paid</button>') +
      '</div></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Bills</h1><p>The household\'s fixed monthly bills — ' + state.bills.length + ' of them, ' + money(paidTotal + unpaidTotal) + ' a month in total.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Bills this month</div><div class="value money">' + money(paidTotal + unpaidTotal) + '</div><div class="sub">' + state.bills.length + ' recurring bills</div></div>' +
    '<div class="card stat good"><div class="label">Already paid</div><div class="value money">' + money(paidTotal) + '</div><div class="sub">' + state.bills.filter(function (b) { return b.paid; }).length + ' bills settled</div></div>' +
    '<div class="card stat ' + (unpaid.length ? "warn" : "good") + '"><div class="label">Still to pay</div><div class="value money">' + money(unpaidTotal) + '</div><div class="sub">' + unpaid.length + ' bill' + (unpaid.length === 1 ? "" : "s") + ' left in ' + monthLabel(state.month).split(" ")[0] + '</div></div>' +
    '</div>' +
    '<div class="card"><h2>All bills</h2><p>Tap “Mark paid” when a bill goes out — the totals above update at once. Subscriptions live separately under <a href="#/subscriptions">Subscriptions</a>.</p>' + rows + '</div>' +
    '<div class="card" style="margin-top:18px"><h2>Add a bill</h2><p>A new recurring bill joins the list above and the calendar at once — mark it paid each month as it goes out.</p>' +
    '<form class="inline" id="bill-form">' +
    '<div class="field" style="flex:1;min-width:180px">Bill<input name="name" type="text" maxlength="60" required placeholder="e.g. Car wash club"></div>' +
    '<div class="field">Amount $<input name="amount" type="number" min="0.01" step="0.01" required placeholder="25.00" style="width:120px"></div>' +
    '<div class="field">Due on day<input name="day" type="number" min="1" max="28" required value="1" style="width:90px"></div>' +
    '<div class="field">Category<select name="category">' + state.categories.filter(function (c) { return c.id !== "income"; }).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join("") + '</select></div>' +
    '<button type="submit">Add bill</button></form></div>';
}

// ---------- goals ----------
function viewGoals() {
  const totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
  const cards = state.goals.map(function (g) {
    const pct = Math.min(Math.round(g.saved / g.target * 100), 100);
    const monthsLeft = g.due ? monthsBetween("2026-11", g.due) : 0;
    const perMonth = monthsLeft > 0 ? Math.ceil((g.target - g.saved) / monthsLeft) : 0;
    return '<div class="card"><div class="goal-head"><h3>' + esc(g.name) + '</h3><span class="money"><strong>' + money(g.saved) + '</strong> <span class="muted">of ' + money(g.target) + '</span></span></div>' +
      '<p class="muted">' + esc(g.note) + (g.due ? ' · due ' + monthLabel(g.due) : '') + '</p>' +
      '<div class="goal-body">' + ringSVG(pct, 84, "#d9a441") +
      '<div style="flex:1">' +
      '<div class="bar"><span style="width:' + pct + '%;background:#d9a441"></span></div>' +
      '<div class="bar-row"><span class="muted">' + pct + '% there</span><span class="muted">' + money(g.target - g.saved) + ' to go</span></div>' +
      (monthsLeft > 0 ? '<p class="muted" style="margin-top:8px">Put aside <strong>' + money(perMonth) + ' a month</strong> and it is done by ' + monthLabel(g.due) + '.</p>' : '') +
      '</div></div>' +
      '<form class="inline" data-goal-form="' + g.id + '" style="margin-top:12px"><div class="field">Add to this goal $<input name="amount" type="number" min="1" step="1" required placeholder="100" style="width:110px"></div><button class="small" type="submit">Add savings</button></form></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Savings goals</h1><p>What the household is saving towards — ' + money(totalSaved) + ' saved of ' + money(totalTarget) + ' across ' + state.goals.length + ' goals.</p></div></div>' +
    '<div class="grid grid-2">' + cards + '</div>' +
    '<div class="card" style="margin-top:18px"><h2>Start a new goal</h2><p>Give it a name, a target and a month to reach it by — Hearth works out the monthly amount.</p>' +
    '<form class="inline" id="goal-form">' +
    '<div class="field" style="flex:1;min-width:180px">Goal<input name="name" type="text" maxlength="60" required placeholder="e.g. New washing machine"></div>' +
    '<div class="field">Target $<input name="target" type="number" min="1" step="1" required placeholder="1000" style="width:120px"></div>' +
    '<div class="field">Due<input name="due" type="month" value="2027-06" required></div>' +
    '<button type="submit">Add goal</button></form></div>';
}

// ---------- reports ----------
function viewReports() {
  const rows = state.history.concat([{ month: "2026-11", income: monthSums("2026-11").income, spent: monthSums("2026-11").spent }]);
  const tableRows = rows.slice().reverse().map(function (r) {
    const saved = r.income - r.spent;
    const rate = r.income > 0 ? Math.round(saved / r.income * 100) : 0;
    return '<tr><td><strong>' + monthLabel(r.month) + '</strong></td><td class="num money pos">' + money(r.income) + '</td><td class="num money neg">' + money(r.spent) + '</td><td class="num money">' + money(saved) + '</td><td class="num">' + rate + '%</td></tr>';
  }).join("");
  const best = state.history.reduce(function (a, b) { return (b.income - b.spent) > (a.income - a.spent) ? b : a; });
  const worst = state.history.reduce(function (a, b) { return (b.income - b.spent) < (a.income - a.spent) ? b : a; });
  const avgSpent = Math.round(rows.reduce(function (s, r) { return s + r.spent; }, 0) / rows.length);
  const avgIncome = Math.round(rows.reduce(function (s, r) { return s + r.income; }, 0) / rows.length);
  // Per-category totals across the six months.
  const catTotals = state.categories.filter(function (c) { return c.id !== "income"; }).map(function (c) {
    const total = MONTHS.reduce(function (s, ym) { return s + (spentByCategory(ym)[c.id] || 0); }, 0);
    return { c: c, total: total, avg: total / 6 };
  }).sort(function (a, b) { return b.total - a.total; });
  const catRows = catTotals.map(function (x) {
    return '<tr><td><span class="dot" style="background:' + x.c.color + '"></span> <strong>' + esc(x.c.name) + '</strong></td><td class="num money">' + money(x.total) + '</td><td class="num money">' + money(x.avg) + '</td><td class="num money">' + money(x.c.budget * 6) + '</td></tr>';
  }).join("");
  return '<div class="page-head"><div><h1>Reports</h1><p>Six months of the household\'s money at a glance — June to November 2026.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Average monthly spend</div><div class="value money">' + money(avgSpent) + '</div><div class="sub">Against ' + money(avgIncome) + ' average income</div></div>' +
    '<div class="card stat good"><div class="label">Best saving month</div><div class="value">' + monthLabel(best.month) + '</div><div class="sub">' + money(best.income - best.spent) + ' kept back (completed months)</div></div>' +
    '<div class="card stat warn"><div class="label">Tightest month</div><div class="value">' + monthLabel(worst.month) + '</div><div class="sub">Only ' + money(worst.income - worst.spent) + ' kept back</div></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Income vs spending</h2><p>Green is what came in, terracotta is what went out.</p>' + barsSVG() +
    '<p class="chart-note">November is still open — its bar grows as the household logs more of the month.</p></div>' +
    '<div class="grid grid-2" style="margin-bottom:18px">' +
    '<div class="card"><h2>Month by month</h2><p>Saved means income minus spending, before money moved into the savings goals.</p>' +
    '<table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th><th class="num">Rate</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' +
    '<div class="card"><h2>Where six months went</h2><p>Every category, June to November 2026, against six months of budget.</p>' +
    '<table><thead><tr><th>Category</th><th class="num">6 months</th><th class="num">Per month</th><th class="num">Budget ×6</th></tr></thead><tbody>' + catRows + '</tbody></table></div>' +
    '</div>';
}
