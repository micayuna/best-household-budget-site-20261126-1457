// Hearth — router, events and actions.
// One job: wire the views together (hash routing, forms, buttons) and
// keep the household record saved. All figures come from state.js; all
// pictures from charts.js; all pages from views.js and tools.js.
const ROUTES = {
  "": viewDashboard,
  "transactions": viewTransactions,
  "budgets": viewBudgets,
  "bills": viewBills,
  "goals": viewGoals,
  "reports": viewReports,
  "planner": viewPlanner,
  "subscriptions": viewSubscriptions,
  "calendar": viewCalendar,
  "accounts": viewAccounts,
  "debt": viewDebt
};

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, "");
  if (hash.indexOf("category/") === 0) return hash;
  return ROUTES[hash] ? hash : "";
}

function render() {
  const route = currentRoute();
  const view = document.getElementById("view");
  if (route.indexOf("category/") === 0) {
    view.innerHTML = viewCategory(route.slice("category/".length));
  } else {
    view.innerHTML = ROUTES[route]();
  }
  document.getElementById("household-chip").textContent = state.household + " · " + monthLabel(state.month);
  document.querySelectorAll("[data-route]").forEach(function (a) {
    const r = a.getAttribute("data-route");
    a.classList.toggle("active", r === route || (route.indexOf("category/") === 0 && r === "budgets"));
  });
  wireForms();
}

function wireForms() {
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
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all", who: "all" };
    state.txFilter.q = q.value;
    render();
    const again = document.getElementById("tx-q");
    if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
  });
  const cat = document.getElementById("tx-cat");
  if (cat) cat.addEventListener("change", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all", who: "all" };
    state.txFilter.cat = cat.value;
    render();
  });
  const who = document.getElementById("tx-who");
  if (who) who.addEventListener("change", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all", who: "all" };
    state.txFilter.who = who.value;
    render();
  });
  const type = document.getElementById("tx-type");
  if (type) type.addEventListener("change", function () {
    state.txFilter = state.txFilter || { q: "", cat: "all", type: "all", who: "all" };
    state.txFilter.type = type.value;
    render();
  });
  // Planner sliders: the three outputs and the sum follow the drag.
  const planForm = document.getElementById("plan-form");
  if (planForm) {
    const syncPlan = function () {
      const n = Number(planForm.needs.value), w = Number(planForm.wants.value), s = Number(planForm.savings.value);
      document.getElementById("plan-needs-out").textContent = n + "%";
      document.getElementById("plan-wants-out").textContent = w + "%";
      document.getElementById("plan-savings-out").textContent = s + "%";
      document.getElementById("plan-sum").textContent = "Needs + wants + savings = " + (n + w + s) + "% of income" +
        ((n + w + s) === 100 ? "." : " — the three should add up to 100%.");
    };
    planForm.querySelectorAll('input[type="range"]').forEach(function (input) {
      input.addEventListener("input", syncPlan);
    });
  }
  // Debt payoff calculator: every input recomputes the payoff at once.
  const debtForm = document.getElementById("debt-form");
  if (debtForm) {
    debtForm.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("input", updateDebtResults);
    });
  }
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
    state.txFilter = { q: "", cat: "all", type: "all", who: "all" };
    render();
  }
  if (action === "toggle-bill") {
    const bill = state.bills.find(function (b) { return b.id === el.getAttribute("data-id"); });
    if (bill) { bill.paid = !bill.paid; saveState(); render(); }
  }
  if (action === "toggle-sub") {
    const sub = state.subscriptions.find(function (s) { return s.id === el.getAttribute("data-id"); });
    if (sub) { sub.active = !sub.active; saveState(); render(); }
  }
  if (action === "cal-day") {
    const day = Number(el.getAttribute("data-day"));
    if (Number.isFinite(day) && day >= 1) { state.calDay = day; render(); }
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
      who: form.who.value,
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
        who: "Maya",
        note: "Saved towards " + goal.name,
        amount: Math.round(amount * 100) / 100
      });
      saveState();
      render();
    }
    return;
  }
  if (e.target.id === "goal-form") {
    e.preventDefault();
    const form = e.target;
    const target = Number(form.target.value);
    if (!form.name.value.trim() || !Number.isFinite(target) || target <= 0) return;
    state.goals.push({
      id: uid("g"),
      name: form.name.value.trim(),
      target: Math.round(target * 100) / 100,
      saved: 0,
      due: form.due.value || "",
      note: "Started November 2026"
    });
    saveState();
    render();
    return;
  }
  if (e.target.id === "sub-form") {
    e.preventDefault();
    const form = e.target;
    const cost = Number(form.cost.value);
    const day = Number(form.day.value);
    if (!form.name.value.trim() || !Number.isFinite(cost) || cost <= 0) return;
    state.subscriptions.push({
      id: uid("s"),
      name: form.name.value.trim(),
      cost: Math.round(cost * 100) / 100,
      day: Number.isFinite(day) && day >= 1 && day <= 28 ? day : 1,
      active: true,
      note: form.note.value.trim() || "Added November 2026"
    });
    saveState();
    render();
    return;
  }
  if (e.target.id === "bill-form") {
    e.preventDefault();
    const form = e.target;
    const amount = Number(form.amount.value);
    const day = Number(form.day.value);
    if (!form.name.value.trim() || !Number.isFinite(amount) || amount <= 0) return;
    state.bills.push({
      id: uid("b"),
      name: form.name.value.trim(),
      day: Number.isFinite(day) && day >= 1 && day <= 28 ? day : 1,
      amount: Math.round(amount * 100) / 100,
      category: form.category.value,
      paid: false
    });
    saveState();
    render();
    return;
  }
  if (e.target.id === "plan-form") {
    e.preventDefault();
    const form = e.target;
    const n = Number(form.needs.value), w = Number(form.wants.value), s = Number(form.savings.value);
    if (n + w + s !== 100) {
      document.getElementById("plan-sum").textContent = "The three should add up to 100% — right now they add up to " + (n + w + s) + "%.";
      return;
    }
    state.plan = { needs: n, wants: w, savings: s };
    saveState();
    render();
    return;
  }
}

function exportCSV() {
  const lines = [["date", "type", "category", "who", "note", "amount"]];
  state.transactions.slice().sort(function (a, b) { return a.date.localeCompare(b.date); }).forEach(function (t) {
    lines.push([t.date, t.type, catById(t.category).name, t.who || "", '"' + t.note.replace(/"/g, '""') + '"', t.amount.toFixed(2)]);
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
