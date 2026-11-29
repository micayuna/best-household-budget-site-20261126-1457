// Hearth — the accounts page: where the household's money actually
// sits. One job: show the balance of every pot the household keeps.
// Every figure is derived from the record in state.js — the checking
// balance is November's income minus November's spending, and each
// savings pot is the balance of its savings goal. Nothing is invented.
function viewAccounts() {
  const sums = monthSums("2026-11");
  const checking = sums.income - sums.spent;
  const pots = state.goals.map(function (g) {
    return { name: g.name, saved: g.saved, target: g.target, due: g.due, note: g.note };
  });
  const potsTotal = pots.reduce(function (s, p) { return s + p.saved; }, 0);
  const total = checking + potsTotal;
  const spending = spentByCategory("2026-11");
  const topCats = state.categories
    .filter(function (c) { return c.id !== "income" && c.id !== "savings"; })
    .map(function (c) { return { c: c, spent: spending[c.id] || 0 }; })
    .sort(function (a, b) { return b.spent - a.spent; })
    .slice(0, 5);
  const topBars = topCats.map(function (x) { return budgetBar(x.c, x.spent); }).join("");
  const potCards = pots.map(function (p) {
    const pct = p.target > 0 ? Math.min(Math.round(p.saved / p.target * 100), 100) : 0;
    return '<div class="card"><div class="goal-head"><h3>' + esc(p.name) + '</h3><span class="money"><strong>' + money(p.saved) + '</strong></span></div>' +
      '<p class="muted">' + esc(p.note) + (p.due ? ' · due ' + monthLabel(p.due) : '') + '</p>' +
      '<div class="goal-body">' + ringSVG(pct, 84, "#d9a441") +
      '<div style="flex:1"><div class="bar"><span style="width:' + pct + '%;background:#d9a441"></span></div>' +
      '<div class="bar-row"><span class="muted">' + pct + '% of the ' + money(p.target) + ' target</span><span class="muted">' + money(p.target - p.saved) + ' to go</span></div></div></div>' +
      '<p style="margin-top:12px"><a href="#/goals">Add savings →</a></p></div>';
  }).join("");
  return '<div class="page-head"><div><h1>Accounts</h1><p>Where the household\'s money sits right now — the everyday checking balance, and the four savings pots the family is building. The pots are the savings goals; the checking balance is November\'s income minus November\'s spending.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat accent"><div class="label">Across all accounts</div><div class="value money">' + money(total) + '</div><div class="sub">Checking plus the four savings pots</div></div>' +
    '<div class="card stat"><div class="label">Everyday checking</div><div class="value money">' + money(checking) + '</div><div class="sub">' + money(sums.income) + ' in, ' + money(sums.spent) + ' out in November</div></div>' +
    '<div class="card stat good"><div class="label">Saved in goal pots</div><div class="value money">' + money(potsTotal) + '</div><div class="sub">Built up across ' + state.goals.length + ' goals</div></div>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-bottom:18px">' +
    '<div class="card"><h2>Everyday checking</h2><p>The money the household can still spend — November\'s income with November\'s spending taken off, including the ' + money(spending.savings || 0) + ' moved into savings.</p>' +
    '<div class="bar-row"><span class="left"><strong>Income in</strong></span><span class="money pos">+' + money(sums.income) + '</span></div>' +
    '<div class="bar-row"><span class="left"><strong>Spent in November</strong></span><span class="money neg">−' + money(sums.spent) + '</span></div>' +
    '<div class="bar-row" style="border-top:1px solid var(--line);padding-top:8px;margin-top:8px"><span class="left"><strong>Left in checking</strong></span><span class="money"><strong>' + money(checking) + '</strong></span></div>' +
    '<p style="margin-top:14px"><a href="#/transactions">See every transaction →</a> · <a href="#/reports">Monthly reports →</a></p></div>' +
    '<div class="card"><h2>Where November went</h2><p>The five largest spends of the month — the rest is in the savings pots and the checking balance above.</p>' + topBars + '</div>' +
    '</div>' +
    '<h2 style="margin-bottom:12px">Savings pots</h2>' +
    '<div class="grid grid-2">' + potCards + '</div>';
}
