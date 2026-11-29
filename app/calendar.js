// Hearth — the month calendar: what happened, and what is due, on
// every day of the month. One job: turn the household record into a
// month grid a family can read at a glance. All figures come from
// state.js; nothing here invents a figure.
function calDayInfo(ym, day) {
  const dateStr = ym + "-" + (day < 10 ? "0" + day : day);
  let spent = 0, income = 0, txs = [];
  txInMonth(ym).forEach(function (t) {
    if (t.date === dateStr) {
      txs.push(t);
      if (t.type === "income") income += t.amount; else spent += t.amount;
    }
  });
  const bills = state.bills.filter(function (b) { return b.day === day; });
  return { dateStr: dateStr, spent: spent, income: income, txs: txs, bills: bills };
}

function viewCalendar() {
  const ym = state.month;
  const parts = ym.split("-");
  const year = Number(parts[0]), month = Number(parts[1]);
  const daysIn = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay(); // 0 = Sunday
  const detailed = txInMonth(ym).length > 0;
  // Stats for the month.
  let biggest = { day: 0, spent: 0 }, incomeDays = 0, incomeTotal = 0;
  for (let d = 1; d <= daysIn; d++) {
    const info = calDayInfo(ym, d);
    if (info.spent > biggest.spent) biggest = { day: d, spent: info.spent };
    if (info.income > 0) { incomeDays++; incomeTotal += info.income; }
  }
  const billsTotal = state.bills.reduce(function (s, b) { return s + b.amount; }, 0);
  const sums = monthSums(ym);
  // The selected day: today when this is November 2026, else the 1st.
  if (state.calDay === undefined || state.calDay > daysIn) state.calDay = (ym === "2026-11" ? 27 : 1);
  const sel = calDayInfo(ym, state.calDay);
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let cells = dows.map(function (d) { return '<div class="cal-dow">' + d + '</div>'; }).join("");
  for (let i = 0; i < firstDow; i++) cells += '<div class="cal-day blank"></div>';
  for (let d = 1; d <= daysIn; d++) {
    const info = calDayInfo(ym, d);
    const isToday = (ym === TODAY.slice(0, 7) && d === Number(TODAY.slice(8, 10)));
    const isSel = d === state.calDay;
    let inner = '<span class="d">' + d + '</span>';
    if (detailed) {
      if (info.spent > 0) inner += '<span class="amt neg">−' + money(info.spent) + '</span>';
      if (info.income > 0) inner += '<span class="amt pos">+' + money(info.income) + '</span>';
    } else {
      inner += '<span class="amt muted">avg ' + money(sums.spent / daysIn) + '</span>';
    }
    info.bills.forEach(function (b) {
      inner += '<span class="amt bill">' + (b.paid ? "✓ " : "○ ") + esc(b.name) + ' · ' + money(b.amount) + '</span>';
    });
    cells += '<button class="cal-day' + (isToday ? " today" : "") + (isSel ? " selected" : "") + '" data-action="cal-day" data-day="' + d + '">' + inner + '</button>';
  }
  const selRows = sel.txs.map(function (t) { return txRow(t, false); }).join("");
  const selBills = sel.bills.length
    ? sel.bills.map(function (b) { return '<li><strong>' + esc(b.name) + '</strong> · ' + money(b.amount) + ' · ' + (b.paid ? 'paid' : 'still due') + '</li>'; }).join("")
    : '<li>No bill falls due on this day.</li>';
  return '<div class="page-head"><div><h1>Calendar</h1><p>Every day of ' + monthLabel(ym) + ' — what the household spent, what came in, and which bills fell due. Tap a day to see its detail.</p></div>' + monthSwitcher() + '</div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Biggest spend day</div><div class="value">' + (biggest.day ? monthLabel(ym).split(" ")[0] + " " + biggest.day : "—") + '</div><div class="sub">' + (biggest.day ? money(biggest.spent) + ' went out that day' : 'No spending recorded') + '</div></div>' +
    '<div class="card stat good"><div class="label">Money-in days</div><div class="value">' + incomeDays + '</div><div class="sub">' + money(incomeTotal) + ' came in on those days</div></div>' +
    '<div class="card stat"><div class="label">Bills due this month</div><div class="value money">' + money(billsTotal) + '</div><div class="sub">' + state.bills.length + ' recurring bills, due across the month</div></div>' +
    '</div>' +
    (detailed ? '' : '<div class="insight"><strong>Day-by-day records start in November 2026.</strong> For ' + monthLabel(ym) + ' the calendar shows the monthly average per day instead — the bills below are still the real ones for this month.</div>') +
    '<div class="card" style="margin-bottom:18px"><div class="cal-grid">' + cells + '</div>' +
    '<p class="chart-note"><span class="dot" style="background:#c94f6d"></span> spent &nbsp; <span class="dot" style="background:#2e7d5b"></span> income in &nbsp; <span class="dot" style="background:#d9a441"></span> bill due &nbsp; · &nbsp;gold outline marks today, ' + monthLabel(TODAY.slice(0, 7)).split(" ")[0] + ' 27.</p></div>' +
    '<div class="card"><h2>' + monthLabel(ym).split(" ")[0] + ' ' + state.calDay + ' in detail</h2>' +
    '<p>' + (sel.txs.length ? money(sel.spent) + ' spent and ' + money(sel.income) + ' came in on this day.' : 'Nothing was recorded on this day.') + '</p>' +
    (selRows ? '<table><thead><tr><th>Date</th><th>What</th><th>Category</th><th>Who</th><th class="num">Amount</th></tr></thead><tbody>' + selRows + '</tbody></table>' : '<p class="muted">No transactions on this day.</p>') +
    '<h3 style="margin-top:16px">Bills due</h3><ul class="plain">' + selBills + '</ul><p><a href="#/bills">All bills →</a></p></div>';
}
