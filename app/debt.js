// Hearth — the debt payoff planner: the fastest way out of a loan.
// One job: show what extra payments do to the household's car loan.
// The loan itself is real household data (state.debts, bill b10, the
// $212 payment in the November ledger); the maths is plain amortisation,
// worked out month by month so the payoff curve is exact.
function payoffSchedule(balance, apr, payment) {
  const r = apr / 100 / 12;
  if (!(balance > 0) || !(payment > 0)) return { never: true, months: 0, totalInterest: 0, series: [] };
  if (payment <= balance * r) return { never: true, months: 0, totalInterest: 0, series: [] };
  let bal = balance, totalInterest = 0, months = 0;
  const series = [Math.round(balance * 100) / 100];
  while (bal > 0.005 && months < 600) {
    const interest = bal * r;
    totalInterest += interest;
    const pay = Math.min(payment, bal + interest);
    bal = bal + interest - pay;
    months++;
    series.push(Math.max(Math.round(bal * 100) / 100, 0));
  }
  return { never: false, months: months, totalInterest: Math.round(totalInterest * 100) / 100, series: series };
}

function payoffMonthLabel(months) {
  // Months from November 2026.
  const base = new Date(2026, 10, 1);
  base.setMonth(base.getMonth() + months);
  return MONTH_NAMES[base.getMonth()] + " " + base.getFullYear();
}

function payoffCurveSVG(baseSeries, extraSeries) {
  const maxBal = Math.max.apply(null, baseSeries.concat(extraSeries, [1]));
  const maxMonths = Math.max(baseSeries.length, extraSeries.length) - 1;
  const W = 640, H = 200, padL = 56, padB = 26, padT = 12;
  const x = function (i) { return padL + i * (W - padL - 10) / Math.max(maxMonths, 1); };
  const y = function (v) { return (H - padB) - (v / maxBal) * (H - padB - padT); };
  const line = function (series) {
    return series.map(function (v, i) { return (i === 0 ? "M" : "L") + x(i).toFixed(1) + "," + y(v).toFixed(1); }).join("");
  };
  let grid = "";
  [0, 1, 2].forEach(function (k) {
    const gy = (H - padB) - k * (H - padB - padT) / 2;
    grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - 10) + '" y2="' + gy + '" stroke="#e3e8dd" stroke-width="1"/>';
    grid += '<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="11" fill="#5b6a60">$' + Math.round(maxBal * k / 2).toLocaleString("en-US") + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Loan balance over time">' + grid +
    '<path d="' + line(baseSeries) + '" fill="none" stroke="#c94f6d" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="' + line(extraSeries) + '" fill="none" stroke="#2e7d5b" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<text x="' + padL + '" y="' + (H - 8) + '" font-size="11" fill="#5b6a60">Now</text>' +
    '<text x="' + (W - 10) + '" y="' + (H - 8) + '" text-anchor="end" font-size="11" fill="#5b6a60">' + maxMonths + ' months</text></svg>' +
    '<p class="legend"><span><span class="dot" style="background:#c94f6d"></span>Paying ' + money(debtCalc().payment) + ' a month</span><span><span class="dot" style="background:#2e7d5b"></span>With the extra payment</span></p>';
}

function debtCalc() {
  if (!state.debtCalc) {
    const d = (state.debts && state.debts[0]) || { balance: 6400, apr: 6.9, payment: 212 };
    state.debtCalc = { balance: d.balance, apr: d.apr, payment: d.payment, extra: 50 };
  }
  return state.debtCalc;
}

function debtResultsHTML() {
  const c = debtCalc();
  const base = payoffSchedule(c.balance, c.apr, c.payment);
  const extra = payoffSchedule(c.balance, c.apr, c.payment + c.extra);
  if (base.never) {
    return '<div class="insight"><strong>That payment never clears the loan.</strong> At ' + money(c.payment) + ' a month the interest alone is ' + money(c.balance * c.apr / 100 / 12) + ' a month — raise the payment above that and the balance starts falling.</div>';
  }
  const saved = Math.round((base.totalInterest - extra.totalInterest) * 100) / 100;
  const monthsSaved = base.months - extra.months;
  return '<div class="grid grid-3" style="margin-bottom:14px">' +
    '<div class="card stat"><div class="label">Debt-free in</div><div class="value">' + base.months + ' mo</div><div class="sub">' + payoffMonthLabel(base.months) + ' at ' + money(c.payment) + ' a month</div></div>' +
    '<div class="card stat warn"><div class="label">Interest in total</div><div class="value money">' + money(base.totalInterest) + '</div><div class="sub">On top of the ' + money(c.balance) + ' borrowed</div></div>' +
    '<div class="card stat good"><div class="label">With ' + money(c.extra) + ' extra a month</div><div class="value">' + extra.months + ' mo</div><div class="sub">Saves ' + money(saved) + ' of interest and ' + monthsSaved + ' months</div></div>' +
    '</div>' +
    '<h2>Balance over time</h2><p>How the loan shrinks month by month — green is with the extra payment, rose without it.</p>' +
    payoffCurveSVG(base.series, extra.series) +
    '<div class="insight" style="margin-top:14px"><strong>Verdict.</strong> ' +
    (c.extra > 0
      ? 'An extra ' + money(c.extra) + ' a month — about ' + money(c.extra / 4.33) + ' a week — clears the loan ' + monthsSaved + ' months sooner and keeps ' + money(saved) + ' of interest in the household\'s pocket.'
      : 'Right now nothing extra goes to the loan. Even ' + money(50) + ' a month extra would bring the payoff forward — drag the slider above to see by how much.') +
    '</div>';
}

function viewDebt() {
  const d = (state.debts && state.debts[0]) || { name: "Family car loan", balance: 6400, apr: 6.9, payment: 212, note: "" };
  const c = debtCalc();
  const bill = state.bills.find(function (b) { return b.id === "b10"; });
  return '<div class="page-head"><div><h1>Debt payoff</h1><p>The fastest way out of the household\'s one loan — ' + esc(d.name) + ', ' + money(d.balance) + ' left at ' + d.apr + '% a year. Change any figure below and the payoff updates at once.</p></div></div>' +
    '<div class="grid grid-3" style="margin-bottom:18px">' +
    '<div class="card stat"><div class="label">Still owed</div><div class="value money">' + money(d.balance) + '</div><div class="sub">' + esc(d.note || "Family car loan") + '</div></div>' +
    '<div class="card stat"><div class="label">Interest rate</div><div class="value">' + d.apr + '%</div><div class="sub">Annual rate on the loan</div></div>' +
    '<div class="card stat"><div class="label">Monthly payment</div><div class="value money">' + money(d.payment) + '</div><div class="sub">' + (bill ? 'Due on the 3rd — ' + (bill.paid ? 'paid for November' : 'still due') + ' · <a href="#/bills">see Bills →</a>' : 'Set in the calculator below') + '</div></div>' +
    '</div>' +
    '<div class="grid grid-2" style="margin-bottom:18px">' +
    '<div class="card"><h2>Work out the payoff</h2><p>Every extra dollar goes straight to the balance — no fees, no penalties for paying early.</p>' +
    '<form id="debt-form">' +
    '<div class="field">Balance left $<input name="balance" type="number" min="1" step="1" value="' + c.balance + '" style="width:130px"></div>' +
    '<div class="field">Annual rate %<input name="apr" type="number" min="0" step="0.1" value="' + c.apr + '" style="width:110px"></div>' +
    '<div class="field">Monthly payment $<input name="payment" type="number" min="1" step="1" value="' + c.payment + '" style="width:130px"></div>' +
    '<div class="field">Extra a month — <output id="debt-extra-out">' + money(c.extra) + '</output><input type="range" name="extra" min="0" max="300" step="10" value="' + c.extra + '"></div>' +
    '</form>' +
    '<p class="muted" style="margin-top:12px">The household already moves ' + money(1200) + ' a month into savings — shifting a slice of that to the loan for a few months is the quickest way to be rid of it.</p></div>' +
    '<div class="card" id="debt-results">' + debtResultsHTML() + '</div>' +
    '</div>';
}

function updateDebtResults() {
  const form = document.getElementById("debt-form");
  if (!form) return;
  const c = debtCalc();
  const bal = Number(form.balance.value), apr = Number(form.apr.value), pay = Number(form.payment.value), ext = Number(form.extra.value);
  if (Number.isFinite(bal) && bal > 0) c.balance = bal;
  if (Number.isFinite(apr) && apr >= 0) c.apr = apr;
  if (Number.isFinite(pay) && pay > 0) c.payment = pay;
  if (Number.isFinite(ext) && ext >= 0) c.extra = ext;
  const out = document.getElementById("debt-extra-out");
  if (out) out.textContent = money(c.extra);
  const res = document.getElementById("debt-results");
  if (res) res.innerHTML = debtResultsHTML();
}
