// Hearth — the newer tools: the 50/30/20 planner, the subscriptions
// list and the per-category detail page. One job: the views the first
// version did not have, each with real figures and working controls.
function splitFor(income, needs, wants, savings) {
  return { needs: income * needs / 100, wants: income * wants / 100, savings: income * savings / 100 };
}

function viewPlanner() {
  const sums = monthSums("2026-11");
  const income = sums.income;
  const spending = spentByCategory("2026-11");
  // The household's own split, from its real November figures.
  const NEED_IDS = ["housing", "groceries", "utilities", "transport", "health", "insurance", "household", "kids", "clothing"];
  const WANT_IDS = ["dining", "entertainment"];
  let needs = 0, wants = 0;
  NEED_IDS.forEach(function (id) { needs += spending[id] || 0; });
  WANT_IDS.forEach(function (id) { wants += spending[id] || 0; });
  const saved = spending.savings || 0;
  const actual = {
    needs: income > 0 ? Math.round(needs / income * 100) : 0,
    wants: income > 0 ? Math.round(wants / income * 100) : 0,
    savings: income > 0 ? Math.round(saved / income * 100) : 0
  };
  const plan = state.plan || { needs: 50, wants: 30, savings: 20 };
  const target = splitFor(income, plan.needs, plan.wants, plan.savings);
  const bar = function (label, actualAmt, actualPct, targetAmt, targetPct, color) {
    const over = actualAmt > targetAmt;
    return '<div class="budget-item"><div class="bar-row"><span class="left"><strong>' + label + '</strong></span>' +
      '<span class="money">' + money(actualAmt) + ' <span class="muted">of ' + money(targetAmt) + ' planned</span></span></div>' +
      '<div class="bar"><span style="width:' + Math.min(actualPct, 100) + '%;background:' + (over ? "#c94f6d" : color) + '"></span></div>' +
      '<div class="bar-row"><span class="muted">' + actualPct + '% of income · target ' + targetPct + '%</span>' +
      (over ? '<span class="over">' + money(actualAmt - targetAmt) + ' over the plan</span>' : '<span class="muted">' + money(targetAmt - actualAmt) + ' of headroom</span>') + '</div></div>';
  };
  const gap = target.savings - saved;
  const verdict = actual.savings >= plan.savings
    ? "The household already saves at least the planned rate — the plan fits how it actually lives."
    : (gap <= wants
      ? "Saving is below the plan by " + (plan.savings - actual.savings) + " points of income. Moving " + money(gap) + " a month from wants into savings would close the gap."
      : "Saving is below the plan by " + (plan.savings - actual.savings) + " points of income. Even moving every dollar of wants (" + money(wants) + ") into savings would still leave " + money(gap - wants) + " a month short — the rest would have to come from the " + money(target.needs - needs) + " of headroom in needs.");
  return '<div class="page-head"><div><h1>Budget planner</h1><p>Split the month\'s income between needs, wants and savings — the 50/30/20 rule, measured against what the household really spent in November 2026.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Monthly income</div><div class="value money">' + money(income) + '</div><div class="sub">November 2026, all sources</div></div>' +
    '<div class="card stat"><div class="label">Needs this month</div><div class="value money">' + money(needs) + '</div><div class="sub">Housing, groceries, utilities, transport, health, insurance, kids, clothing</div></div>' +
    '<div class="card stat"><div class="label">Wants this month</div><div class="value money">' + money(wants) + '</div><div class="sub">Dining out and entertainment</div></div>' +
    '</div>' +
    '<div class="grid grid-2">' +
    '<div class="card"><h2>Your plan</h2><p>Drag the split to fit the household — the money amounts follow at once.</p>' +
    '<form id="plan-form">' +
    '<div class="field">Needs — <output id="plan-needs-out">' + plan.needs + '%</output><input type="range" name="needs" min="30" max="70" step="5" value="' + plan.needs + '"></div>' +
    '<div class="field">Wants — <output id="plan-wants-out">' + plan.wants + '%</output><input type="range" name="wants" min="10" max="50" step="5" value="' + plan.wants + '"></div>' +
    '<div class="field">Savings — <output id="plan-savings-out">' + plan.savings + '%</output><input type="range" name="savings" min="5" max="40" step="5" value="' + plan.savings + '"></div>' +
    '<p class="muted" id="plan-sum">Needs + wants + savings = ' + (plan.needs + plan.wants + plan.savings) + '% of income.</p>' +
    '<button type="submit">Save this plan</button></form>' +
    '<p class="muted" style="margin-top:12px">The classic 50/30/20 split is the starting point — a household with rent at ' + money(spending.housing || 0) + ' a month may need more room for needs, and that is fine as long as the three add up to 100%.</p></div>' +
    '<div class="card"><h2>Plan vs reality</h2><p>November\'s real spending against the plan above.</p>' +
    bar("Needs", needs, actual.needs, target.needs, plan.needs, "#1d4d3b") +
    bar("Wants", wants, actual.wants, target.wants, plan.wants, "#d96c3f") +
    bar("Savings", saved, actual.savings, target.savings, plan.savings, "#d9a441") +
    '<div class="insight" style="margin-top:14px"><strong>Verdict.</strong> ' + verdict + '</div></div>' +
    '</div>';
}

// ---------- subscriptions ----------
function viewSubscriptions() {
  const t = subTotals();
  const rows = state.subscriptions.slice().sort(function (a, b) { return a.day - b.day; }).map(function (s) {
    return '<div class="bill-row"><div><strong>' + esc(s.name) + '</strong><div class="when">' + esc(s.note) + ' · renews on the ' + s.day + 'th</div></div>' +
      '<div style="text-align:right"><div class="money"><strong>' + money(s.cost) + '</strong> <span class="muted">/ month</span></div>' +
      (s.active
        ? '<span class="paid">● Active</span> <button class="danger" data-action="toggle-sub" data-id="' + s.id + '">Pause</button>'
        : '<span class="due">Paused</span> <button class="small" data-action="toggle-sub" data-id="' + s.id + '">Resume</button>') +
      '</div></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Subscriptions</h1><p>The small monthly charges that are easy to forget — ' + t.active + ' active of ' + t.count + ' in total.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Active subscriptions</div><div class="value">' + t.active + '</div><div class="sub">' + t.count + ' tracked in total</div></div>' +
    '<div class="card stat warn"><div class="label">Cost per month</div><div class="value money">' + money(t.monthly) + '</div><div class="sub">Only the active ones</div></div>' +
    '<div class="card stat"><div class="label">Cost per year</div><div class="value money">' + money(t.yearly) + '</div><div class="sub">Pausing one saves its share at once</div></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>All subscriptions</h2><p>Pause one you no longer use — the totals above update at once. Fixed bills live under <a href="#/bills">Bills</a>.</p>' + rows + '</div>' +
    '<div class="card"><h2>Add a subscription</h2>' +
    '<form class="inline" id="sub-form">' +
    '<div class="field" style="flex:1;min-width:180px">Name<input name="name" type="text" maxlength="60" required placeholder="e.g. CloudDrive"></div>' +
    '<div class="field">Cost $ / month<input name="cost" type="number" min="0.01" step="0.01" required placeholder="9.99" style="width:120px"></div>' +
    '<div class="field">Renews on day<input name="day" type="number" min="1" max="28" required value="1" style="width:90px"></div>' +
    '<div class="field" style="flex:1;min-width:160px">Note<input name="note" type="text" maxlength="80" placeholder="What is it for?"></div>' +
    '<button type="submit">Add subscription</button></form></div>';
}

// ---------- category detail ----------
function viewCategory(catId) {
  const cat = catById(catId);
  if (!cat || cat.id === "income") return viewBudgets();
  const spending = spentByCategory(state.month);
  const spent = spending[cat.id] || 0;
  const pct = cat.budget > 0 ? Math.round(spent / cat.budget * 100) : 0;
  const series = categorySeries(cat.id);
  const avg = Math.round(series.reduce(function (s, r) { return s + r.spent; }, 0) / series.length);
  const txs = txInMonth(state.month).filter(function (t) { return t.category === cat.id; })
    .sort(function (a, b) { return b.date.localeCompare(a.date); });
  const rows = txs.map(function (t) { return txRow(t, false); }).join("");
  const whoTotals = {};
  txs.forEach(function (t) { whoTotals[t.who] = (whoTotals[t.who] || 0) + t.amount; });
  const whoLine = Object.keys(whoTotals).sort(function (a, b) { return whoTotals[b] - whoTotals[a]; })
    .map(function (m) { return esc(m) + ' ' + money(whoTotals[m]); }).join(" · ");
  return '<div class="page-head"><div><h1><span class="dot" style="background:' + cat.color + '"></span> ' + esc(cat.name) + '</h1>' +
    '<p>' + money(spent) + ' spent in ' + monthLabel(state.month) + ' against a ' + money(cat.budget) + ' budget — ' + pct + '% used, ' + money(cat.budget - spent) + ' left.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Spent this month</div><div class="value money">' + money(spent) + '</div><div class="sub">' + pct + '% of the ' + money(cat.budget) + ' budget</div></div>' +
    '<div class="card stat"><div class="label">6-month average</div><div class="value money">' + money(avg) + '</div><div class="sub">June to November 2026</div></div>' +
    '<div class="card stat"><div class="label">Transactions</div><div class="value">' + txs.length + '</div><div class="sub">' + (whoLine || "No spending recorded") + '</div></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Month by month</h2><p>Spending on ' + esc(cat.name) + ' across the last six months.</p>' + categoryBarsSVG(series, cat.color) + '</div>' +
    '<div class="card"><h2>Transactions in ' + esc(cat.name) + '</h2>' +
    (rows
      ? '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Who</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>'
      : '<p class="muted">Nothing in this category for ' + monthLabel(state.month) + '.</p>') +
    '<p style="margin-top:12px"><button class="secondary small" data-action="edit-budget" data-id="' + cat.id + '">Change the ' + esc(cat.name) + ' budget</button> · <a href="#/budgets">Back to all budgets</a></p></div>';
}
