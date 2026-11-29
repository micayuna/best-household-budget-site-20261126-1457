// Hearth — state and household arithmetic.
// One job: load and save the household record, and answer every question
// the views ask about it (totals, per-category and per-member spending,
// bills and subscriptions, month history). No rendering lives here.
const STORE_KEY = "hearth-budget-v1";
const MONTHS = [
  "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"
];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
// The household's "today" inside the record: 27 November 2026.
const TODAY = "2026-11-27";

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) {
        // Records saved by the first version have no member or
        // subscription data; fill the gaps instead of wiping them.
        if (!Array.isArray(parsed.subscriptions)) parsed.subscriptions = JSON.parse(JSON.stringify(HEARTH_SEED.subscriptions));
        if (!Array.isArray(parsed.debts)) parsed.debts = JSON.parse(JSON.stringify(HEARTH_SEED.debts));
        // Records saved before the car loan joined the ledger: add its
        // bill and its November payment so the books still balance.
        if (!parsed.bills.some(function (b) { return b.id === "b10"; })) parsed.bills.push({ id: "b10", name: "Car loan", day: 3, amount: 212, category: "transport", paid: true });
        if (!parsed.transactions.some(function (t) { return t.id === "t33"; })) parsed.transactions.push({ id: "t33", date: "2026-11-03", type: "expense", category: "transport", note: "Car loan payment — November", amount: 212, who: "Daniel" });
        parsed.transactions.forEach(function (t) { if (!t.who) t.who = "Maya"; });
        parsed.goals.forEach(function (g) { if (g.due === undefined) g.due = ""; });
        return parsed;
      }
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

// ---------- small helpers ----------
function money(n) {
  return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function money0(n) {
  return "$" + Math.round(Number(n)).toLocaleString("en-US");
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
}
function monthLabel(ym) {
  const parts = ym.split("-");
  return MONTH_NAMES[Number(parts[1]) - 1] + " " + parts[0];
}
function monthIndex(ym) { return MONTHS.indexOf(ym); }
function monthsBetween(fromYm, toYm) {
  const a = fromYm.split("-").map(Number), b = toYm.split("-").map(Number);
  return (b[0] - a[0]) * 12 + (b[1] - a[1]);
}

// ---------- lookups ----------
function catById(id) {
  return state.categories.find(function (c) { return c.id === id; }) || { id: id, name: id, budget: 0, color: "#888888", icon: "•" };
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
function spentByMember(ym) {
  const out = {};
  state.members.forEach(function (m) { out[m] = 0; });
  txInMonth(ym).forEach(function (t) {
    if (t.type === "expense" && out[t.who] !== undefined) out[t.who] += t.amount;
  });
  return out;
}
// Spending on each day of a month, for the trend chart (November only
// has day-by-day records; earlier months fall back to a flat average).
function dailySeries(ym) {
  const daysIn = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
  const days = [];
  for (let d = 1; d <= daysIn; d++) days.push(0);
  const txs = txInMonth(ym);
  if (txs.length) {
    txs.forEach(function (t) {
      if (t.type === "expense") days[Number(t.date.slice(8, 10)) - 1] += t.amount;
    });
    return days;
  }
  const h = state.history.find(function (x) { return x.month === ym; });
  if (h) {
    const avg = h.spent / daysIn;
    for (let d = 0; d < daysIn; d++) days[d] = avg;
  }
  return days;
}
// One category's spending across all six months, for its detail page.
function categorySeries(catId) {
  return MONTHS.map(function (ym) {
    const byCat = spentByCategory(ym);
    return { month: ym, spent: byCat[catId] || 0 };
  });
}
function subTotals() {
  const active = state.subscriptions.filter(function (s) { return s.active; });
  const monthly = active.reduce(function (s, x) { return s + x.cost; }, 0);
  return { count: state.subscriptions.length, active: active.length, monthly: monthly, yearly: monthly * 12 };
}
function upcomingBills(days) {
  const todayDay = Number(TODAY.slice(8, 10));
  return state.bills
    .filter(function (b) { return !b.paid && b.day >= todayDay && b.day <= todayDay + days; })
    .sort(function (a, b) { return a.day - b.day; });
}
function shiftMonth(dir) {
  const i = monthIndex(state.month) + dir;
  if (i >= 0 && i < MONTHS.length) { state.month = MONTHS[i]; saveState(); render(); }
}
