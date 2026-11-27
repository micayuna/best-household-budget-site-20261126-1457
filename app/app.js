// Hearth — household budget planner.
// Vanilla JavaScript, no libraries, no network. All state lives in
// localStorage under one key; the seed in data.js loads exactly once.
const STORE_KEY = "hearth-budget-v1";
const MONTHS = [
  "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"
];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch (e) { /* corrupted store: fall through to the seed */ }
  const fresh = JSON.parse(JSON.stringify(HEARTH_SEED));
  fresh.month = "2026-11";
  return fresh;
}

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

let state = loadState();

// ---------- helpers ----------
function money(n) {
  return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function money0(n) {
  return "$" + Math.round(Number(n)).toLocaleString("en-US");
}
function catById(id) {
  return state.categories.find(function (c) { return c.id === id; }) || { id: id, name: id, budget: 0, color: "#888888", icon: "•" };
}
function monthLabel(ym) {
  const parts = ym.split("-");
  return MONTH_NAMES[Number(parts[1]) - 1] + " " + parts[0];
}
function txInMonth(ym) {
  return state.transactions.filter(function (t) { return t.date.slice(0, 7) === ym; });
}
function monthSums(ym) {
  const txs = txInMonth(ym);
  if (txs.length) {
    let income = 0, spent = 0;
    txs.forEach(function (t) {
      if (t.type === "income") income += t.amount; else spent += t.amount;
    });
    return { income: income, spent: spent, detailed: true };
  }
  const h = state.history.find(function (x) { return x.month === ym; });
  if (h) return { income: h.income, spent: h.spent, detailed: false };
  return { income: 0, spent: 0, detailed: false };
}
function spentByCategory(ym) {
  const out = {};
  state.categories.forEach(function (c) { out[c.id] = 0; });
  const txs = txInMonth(ym);
  if (txs.length) {
    txs.forEach(function (t) { if (t.type === "expense") out[t.category] = (out[t.category] || 0) + t.amount; });
    return out;
  }
  const detail = state.historyDetail && state.historyDetail[ym];
  if (detail) {
    Object.keys(detail).forEach(function (k) { out[k] = detail[k]; });
  }
  return out;
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
}
function monthIndex(ym) { return MONTHS.indexOf(ym); }
function shiftMonth(dir) {
  const i = monthIndex(state.month) + dir;
  if (i >= 0 && i < MONTHS.length) { state.month = MONTHS[i]; saveState(); render(); }
}

// ---------- charts (hand-drawn SVG, no library) ----------
function donutSVG(spending, size) {
  const entries = Object.keys(spending)
    .map(function (id) { return { cat: catById(id), amount: spending[id] }; })
    .filter(function (e) { return e.amount > 0 && e.cat.id !== "income"; })
    .sort(function (a, b) { return b.amount - a.amount; });
  const total = entries.reduce(function (s, e) { return s + e.amount; }, 0);
  if (!total) return "<p class='muted'>No spending recorded this month yet.</p>";
  const shown = entries.slice(0, 7);
  const other = entries.slice(7).reduce(function (s, e) { return s + e.amount; }, 0);
  if (other > 0) shown.push({ cat: { name: "Everything else", color: "#cbbfa8" }, amount: other });
  const r = size / 2 - 14, cx = size / 2, cy = size / 2, circ = 2 * Math.PI * r;
  let offset = 0;
  const arcs = shown.map(function (e) {
    const frac = e.amount / total;
    const dash = Math.max(frac * circ - 2, 1);
    const s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + e.cat.color + '" stroke-width="26" stroke-dasharray="' + dash.toFixed(1) + ' ' + circ.toFixed(1) + '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    offset += frac * circ;
    return s;
  }).join("");
  const legend = shown.map(function (e) {
    return '<span><span class="dot" style="background:' + e.cat.color + '"></span>' + esc(e.cat.name) + ' · ' + money0(e.amount) + '</span>';
  }).join("");
  return '<div class="donut-wrap"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Spending by category">' + arcs +
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="24" font-weight="700" fill="#22312a">' + money0(total) + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-size="12" fill="#5b6a60">spent in ' + monthLabel(state.month).split(" ")[0] + '</text></svg>' +
    '<div class="legend">' + legend + '</div></div>';
}

function barsSVG() {
  const rows = state.history.concat([{ month: "2026-11", income: monthSums("2026-11").income, spent: monthSums("2026-11").spent }]);
  const max = Math.max.apply(null, rows.map(function (r) { return Math.max(r.income, r.spent); }));
  const W = 640, H = 260, base = H - 34, top = 16;
  let bars = "";
  rows.forEach(function (r, i) {
    const x = 30 + i * 100;
    const ih = (r.income / max) * (base - top);
    const sh = (r.spent / max) * (base - top);
    bars += '<rect x="' + x + '" y="' + (base - ih).toFixed(0) + '" width="34" height="' + ih.toFixed(0) + '" rx="4" fill="#2e7d5b"><title>Income ' + monthLabel(r.month) + ': ' + money(r.income) + '</title></rect>';
    bars += '<rect x="' + (x + 38) + '" y="' + (base - sh).toFixed(0) + '" width="34" height="' + sh.toFixed(0) + '" rx="4" fill="#d96c3f"><title>Spent ' + monthLabel(r.month) + ': ' + money(r.spent) + '</title></rect>';
    bars += '<text x="' + (x + 36) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" fill="#5b6a60">' + monthLabel(r.month).slice(0, 3) + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Income versus spending, June to November 2026">' +
    '<line x1="14" y1="' + base + '" x2="' + (W - 10) + '" y2="' + base + '" stroke="#e6dccb" stroke-width="1"/>' + bars + '</svg>' +
    '<p class="legend"><span><span class="dot" style="background:#2e7d5b"></span>Income</span><span><span class="dot" style="background:#d96c3f"></span>Spent</span></p>';
}

// ---------- shared bits ----------
function monthSwitcher() {
  const i = monthIndex(state.month);
  return '<div class="toolbar" style="margin-bottom:0">' +
    '<button class="secondary small" data-action="prev-month" ' + (i === 0 ? "disabled" : "") + '>← ' + (i > 0 ? monthLabel(MONTHS[i - 1]).split(" ")[0] : "") + '</button>' +
    '<strong>' + monthLabel(state.month) + '</strong>' +
    '<button class="secondary small" data-action="next-month" ' + (i === MONTHS.length - 1 ? "disabled" : "") + '>' + (i < MONTHS.length - 1 ? monthLabel(MONTHS[i + 1]).split(" ")[0] : "") + ' →</button>' +
    '</div>';
}
function addForm(compact) {
  const cats = state.categories.filter(function (c) { return c.id !== "income"; });
  const options = cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join("");
  return '<form class="inline" id="add-form">' +
    '<div class="field">Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
    '<div class="field">Amount $<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" style="width:110px"></div>' +
    '<div class="field">Category<select name="category">' + options + '</select></div>' +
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

// ---------- views ----------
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
  const rows = recent.map(function (t) {
    const cat = catById(t.category);
    return '<tr><td>' + t.date.slice(5) + '</td><td>' + esc(t.note) + '</td><td><span class="tag' + (t.type === "income" ? " income" : "") + '">' + esc(cat.name) + '</span></td>' +
      '<td class="num money ' + (t.type === "income" ? "pos" : "neg") + '">' + (t.type === "income" ? "+" : "−") + money(t.amount) + '</td></tr>';
  }).join("");
  const topBars = topCats
    .map(function (c) { return { c: c, spent: spending[c.id] || 0 }; })
    .sort(function (a, b) { return b.spent - a.spent; })
    .slice(0, 4)
    .map(function (x) { return budgetBar(x.c, x.spent); }).join("");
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
    '<div class="grid grid-2">' +
    '<div class="card"><h2>Latest activity</h2><p>The most recent money in and out.</p>' +
    (rows ? '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table><p style="margin-top:12px"><a href="#/transactions">All transactions →</a></p>'
      : '<p class="muted">No day-by-day records for this month yet — detailed records start in November 2026. See <a href="#/reports">Reports</a> for the monthly totals.</p>') +
    '</div>' +
    '<div class="card"><h2>Add something</h2><p>Log a spend or a bit of income the moment it happens.</p>' + addForm(true) + '<p class="muted" style="margin-top:12px">Saved in this browser only — nothing leaves the household.</p></div>' +
    '</div>';
}

function viewTransactions() {
  const sums = monthSums(state.month);
  const txs = txInMonth(state.month).slice().sort(function (a, b) { return b.date.localeCompare(a.date) || b.id.localeCompare(a.id); });
  const filter = state.txFilter || { q: "", cat: "all", type: "all" };
  const shown = txs.filter(function (t) {
    if (filter.cat !== "all" && t.category !== filter.cat) return false;
    if (filter.type !== "all" && t.type !== filter.type) return false;
    if (filter.q && t.note.toLowerCase().indexOf(filter.q.toLowerCase()) < 0) return false;
    return true;
  });
  const rows = shown.map(function (t) {
    const cat = catById(t.category);
    return '<tr><td>' + t.date + '</td><td>' + esc(t.note) + '</td><td><span class="tag' + (t.type === "income" ? " income" : "") + '">' + esc(cat.name) + '</span></td>' +
      '<td class="num money ' + (t.type === "income" ? "pos" : "neg") + '">' + (t.type === "income" ? "+" : "−") + money(t.amount) + '</td>' +
      '<td class="num"><button class="danger" data-action="delete-tx" data-id="' + t.id + '">Delete</button></td></tr>';
  }).join("");
  const catOptions = '<option value="all">All categories</option>' + state.categories.map(function (c) {
    return '<option value="' + c.id + '"' + (filter.cat === c.id ? " selected" : "") + '>' + esc(c.name) + '</option>';
  }).join("");
  return '<div class="page-head"><div><h1>Transactions</h1><p>Every dollar in and out for ' + monthLabel(state.month) + ' — ' + txs.length + ' records, ' + money(sums.income) + ' in and ' + money(sums.spent) + ' out.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Add a transaction</h2>' + addForm(false) + '</div>' +
    '<div class="card"><h2>All transactions</h2>' +
    '<div class="toolbar"><label class="field">Search <input type="search" id="tx-q" placeholder="e.g. GreenMart" value="' + esc(filter.q) + '"></label>' +
    '<label class="field">Category <select id="tx-cat">' + catOptions + '</select></label>' +
    '<label class="field">Type <select id="tx-type"><option value="all"' + (filter.type === "all" ? " selected" : "") + '>All</option><option value="income"' + (filter.type === "income" ? " selected" : "") + '>Income</option><option value="expense"' + (filter.type === "expense" ? " selected" : "") + '>Expense</option></select></label>' +
    '<button class="secondary small" data-action="export-csv">Download CSV</button></div>' +
    (txs.length === 0
      ? '<p class="muted">No day-by-day records for ' + monthLabel(state.month) + ' — detailed records start in November 2026. Monthly totals: ' + money(sums.income) + ' in, ' + money(sums.spent) + ' out. See <a href="#/reports">Reports</a>.</p>'
      : (shown.length === 0
        ? '<p class="muted">Nothing matches those filters. <button class="secondary small" data-action="clear-filters">Clear filters</button></p>'
        : '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th class="num"> </th></tr></thead><tbody>' + rows + '</tbody></table>')) +
    '</div>';
}

function viewBudgets() {
  const spending = spentByCategory(state.month);
  const items = state.categories.filter(function (c) { return c.id !== "income"; }).map(function (c) {
    const spent = spending[c.id] || 0;
    return '<div class="budget-item"><div class="bar-row"><span class="left"><span class="dot" style="background:' + c.color + '"></span><strong>' + esc(c.name) + '</strong></span>' +
      '<span class="money">' + money(spent) + ' of ' + money(c.budget) + '</span></div>' +
      '<div class="bar"><span style="width:' + (c.budget > 0 ? Math.min(Math.round(spent / c.budget * 100), 100) : 0) + '%;background:' + (spent > c.budget ? "#c94f6d" : c.color) + '"></span></div>' +
      '<div class="bar-row"><span class="muted">' + (c.budget > 0 ? Math.round(spent / c.budget * 100) + '% used' : 'no budget set') + '</span>' +
      '<span>' + (spent > c.budget ? '<span class="over">' + money(spent - c.budget) + ' over</span>' : '<span class="muted">' + money(c.budget - spent) + ' left</span>') +
      ' · <button class="danger" data-action="edit-budget" data-id="' + c.id + '">Change budget</button></span></div></div>';
  }).join("");
  const totalBudget = state.categories.reduce(function (s, c) { return s + (c.id === "income" ? 0 : c.budget); }, 0);
  const totalSpent = Object.keys(spending).reduce(function (s, k) { return s + (spending[k] || 0); }, 0);
  const over = state.categories.filter(function (c) { return c.id !== "income" && (spending[c.id] || 0) > c.budget; });
  return '<div class="page-head"><div><h1>Budgets</h1><p>One monthly budget per category for ' + monthLabel(state.month) + '. ' + money(totalSpent) + ' spent against ' + money(totalBudget) + ' budgeted.</p></div>' + monthSwitcher() + '</div>' +
    (over.length
      ? '<div class="insight"><strong>' + over.length + (over.length === 1 ? ' category is' : ' categories are') + ' over budget:</strong> ' + over.map(function (c) { return esc(c.name) + ' (' + money((spending[c.id] || 0) - c.budget) + ' over)'; }).join(", ") + '. Nothing else is close to its limit.</div>'
      : '<div class="insight"><strong>All inside the lines.</strong> No category is over budget in ' + monthLabel(state.month) + '.</div>') +
    '<div class="card">' + items + '</div>';
}

function viewBills() {
  const sums = monthSums(state.month);
  const unpaid = state.bills.filter(function (b) { return !b.paid; });
  const unpaidTotal = unpaid.reduce(function (s, b) { return s + b.amount; }, 0);
  const paidTotal = state.bills.filter(function (b) { return b.paid; }).reduce(function (s, b) { return s + b.amount; }, 0);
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
    '<div class="card"><h2>All bills</h2><p>Tap “Mark paid” when a bill goes out — the totals above update at once.</p>' + rows + '</div>';
}

function viewGoals() {
  const totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
  const totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
  const cards = state.goals.map(function (g) {
    const pct = Math.min(Math.round(g.saved / g.target * 100), 100);
    return '<div class="card"><div class="goal-head"><h3>' + esc(g.name) + '</h3><span class="money"><strong>' + money(g.saved) + '</strong> <span class="muted">of ' + money(g.target) + '</span></span></div>' +
      '<p class="muted">' + esc(g.note) + '</p>' +
      '<div class="bar"><span style="width:' + pct + '%;background:#d9a441"></span></div>' +
      '<div class="bar-row"><span class="muted">' + pct + '% there</span><span class="muted">' + money(g.target - g.saved) + ' to go</span></div>' +
      '<form class="inline" data-goal-form="' + g.id + '" style="margin-top:12px"><div class="field">Add to this goal $<input name="amount" type="number" min="1" step="1" required placeholder="100" style="width:110px"></div><button class="small" type="submit">Add savings</button></form></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Savings goals</h1><p>What the household is saving towards — ' + money(totalSaved) + ' saved of ' + money(totalTarget) + ' across ' + state.goals.length + ' goals.</p></div></div>' +
    '<div class="grid grid-2">' + cards + '</div>';
}

function viewReports() {
  const rows = state.history.concat([{ month: "2026-11", income: monthSums("2026-11").income, spent: monthSums("2026-11").spent }]);
  const tableRows = rows.slice().reverse().map(function (r) {
    const saved = r.income - r.spent;
    const rate = r.income > 0 ? Math.round(saved / r.income * 100) : 0;
    return '<tr><td><strong>' + monthLabel(r.month) + '</strong></td><td class="num money pos">' + money(r.income) + '</td><td class="num money neg">' + money(r.spent) + '</td><td class="num money">' + money(saved) + '</td><td class="num">' + rate + '%</td></tr>';
  }).join("");
  const best = state.history.reduce(function (a, b) { return (b.income - b.spent) > (a.income - a.spent) ? b : a; });
  const avgSpent = Math.round(rows.reduce(function (s, r) { return s + r.spent; }, 0) / rows.length);
  return '<div class="page-head"><div><h1>Reports</h1><p>Six months of the household\'s money at a glance — June to November 2026.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Average monthly spend</div><div class="value money">' + money(avgSpent) + '</div><div class="sub">Across the last 6 months</div></div>' +
    '<div class="card stat good"><div class="label">Best saving month</div><div class="value">' + monthLabel(best.month) + '</div><div class="sub">' + money(best.income - best.spent) + ' kept back (completed months)</div></div>' +
    '<div class="card stat"><div class="label">November so far</div><div class="value money">' + money(monthSums("2026-11").spent) + '</div><div class="sub">Against ' + money(monthSums("2026-11").income) + ' income</div></div>' +
    '</div>' +
    '<div class="card" style="margin-bottom:18px"><h2>Income vs spending</h2><p>Green is what came in, terracotta is what went out.</p>' + barsSVG() +
    '<p class="chart-note">November is still open — its bar grows as the household logs more of the month.</p></div>' +
    '<div class="card"><h2>Month by month</h2><p>Saved means income minus spending, before money moved into the savings goals.</p>' +
    '<table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th><th class="num">Rate</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>';
}

// ---------- router ----------
const ROUTES = {
  "": viewDashboard,
  "transactions": viewTransactions,
  "budgets": viewBudgets,
  "bills": viewBills,
  "goals": viewGoals,
  "reports": viewReports
};

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, "");
  return ROUTES[hash] ? hash : "";
}

function render() {
  const route = currentRoute();
  document.getElementById("view").innerHTML = ROUTES[route]();
  document.getElementById("household-chip").textContent = state.household + " · " + monthLabel(state.month);
  document.querySelectorAll("[data-route]").forEach(function (a) {
    a.classList.toggle("active", a.getAttribute("data-route") === route);
  });
  const addFormEl = document.getElementById("add-form");
  if (addFormEl) {
    const typeSel = addFormEl.querySelector('select[name="type"]');
    const catSel = addFormEl.querySelector('select[name="category"]');
    const syncCat = function () { catSel.disabled = typeSel.value === "income"; };
    typeSel.addEventListener("change", syncCat);
    syncCat();
  }
  const q = document.getElementById("tx-q");
  if (q) q.addEventListener("input", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all" };
    state.txFilter.q = q.value;
    render();
    const again = document.getElementById("tx-q");
    if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
  });
  const cat = document.getElementById("tx-cat");
  if (cat) cat.addEventListener("change", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all" };
    state.txFilter.cat = cat.value;
    render();
  });
  const type = document.getElementById("tx-type");
  if (type) type.addEventListener("change", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all" };
    state.txFilter.type = type.value;
    render();
  });
}

// ---------- actions ----------
function onAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.getAttribute("data-action");
  if (action === "prev-month") shiftMonth(-1);
  if (action === "next-month") shiftMonth(1);
  if (action === "delete-tx") {
    const id = el.getAttribute("data-id");
    state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
    saveState(); render();
  }
  if (action === "clear-filters") {
    state.txFilter = { q: "", cat: "all", type: "all" };
    render();
  }
  if (action === "toggle-bill") {
    const bill = state.bills.find(function (b) { return b.id === el.getAttribute("data-id"); });
    if (bill) { bill.paid = !bill.paid; saveState(); render(); }
  }
  if (action === "edit-budget") {
    const cat = catById(el.getAttribute("data-id"));
    const next = window.prompt("Monthly budget for " + cat.name + " (currently " + money(cat.budget) + "):", String(cat.budget));
    if (next === null) return;
    const value = Math.round(Number(next) * 100) / 100;
    if (Number.isFinite(value) && value >= 0) { cat.budget = value; saveState(); render(); }
  }
  if (action === "export-csv") exportCSV();
}

function onSubmit(e) {
  if (e.target.id === "add-form") {
    e.preventDefault();
    const form = e.target;
    const amount = Number(form.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const type = form.type.value;
    state.transactions.push({
      id: uid("t"),
      date: form.date.value || "2026-11-27",
      type: type,
      category: type === "income" ? "income" : form.category.value,
      note: form.note.value.trim(),
      amount: Math.round(amount * 100) / 100
    });
    saveState();
    render();
    return;
  }
  const goalId = e.target.getAttribute && e.target.getAttribute("data-goal-form");
  if (goalId) {
    e.preventDefault();
    const amount = Number(e.target.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const goal = state.goals.find(function (g) { return g.id === goalId; });
    if (goal) {
      goal.saved = Math.round((goal.saved + amount) * 100) / 100;
      state.transactions.push({
        id: uid("t"),
        date: "2026-11-27",
        type: "expense",
        category: "savings",
        note: "Saved towards " + goal.name,
        amount: Math.round(amount * 100) / 100
      });
      saveState();
      render();
    }
  }
}

function exportCSV() {
  const lines = [["date", "type", "category", "note", "amount"]];
  state.transactions.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (t) {
    lines.push([t.date, t.type, catById(t.category).name, '"' + t.note.replace(/"/g, '""') + '"', t.amount.toFixed(2)]);
  });
  const blob = new Blob([lines.map(function (r) { return r.join(","); }).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "hearth-transactions-" + state.month + ".csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

window.addEventListener("hashchange", render);
document.addEventListener("click", onAction);
document.addEventListener("submit", onSubmit);
render();
