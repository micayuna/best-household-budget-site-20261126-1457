// Hearth seed data — the Alvarez household, November 2026.
// Every figure is the household's own record: salaries, bills, groceries
// and the small daily spends that add up. The app loads this once, then
// keeps everything the household adds in localStorage.
const HEARTH_SEED = {
  household: "The Alvarez Household",
  members: ["Maya", "Daniel", "Sofia", "Leo"],
  month: "2026-11",
  categories: [
    { id: "housing", name: "Housing", budget: 1850, color: "#1d4d3b", icon: "⌂" },
    { id: "groceries", name: "Groceries", budget: 900, color: "#2e7d5b", icon: "◉" },
    { id: "utilities", name: "Utilities", budget: 420, color: "#3a86a8", icon: "⚡" },
    { id: "transport", name: "Transport", budget: 380, color: "#b7791f", icon: "➤" },
    { id: "dining", name: "Dining Out", budget: 320, color: "#d96c3f", icon: "✦" },
    { id: "entertainment", name: "Entertainment", budget: 180, color: "#8e6cc8", icon: "♪" },
    { id: "health", name: "Health", budget: 250, color: "#c94f6d", icon: "+" },
    { id: "kids", name: "Kids & School", budget: 300, color: "#4a7fb5", icon: "✎" },
    { id: "clothing", name: "Clothing", budget: 150, color: "#7a6a53", icon: "◈" },
    { id: "household", name: "Household", budget: 200, color: "#5f7161", icon: "▣" },
    { id: "insurance", name: "Insurance", budget: 400, color: "#546e7a", icon: "◆" },
    { id: "savings", name: "Savings", budget: 1200, color: "#d9a441", icon: "⬢" },
    { id: "income", name: "Income", budget: 0, color: "#1d4d3b", icon: "$" }
  ],
  transactions: [
    { id: "t01", date: "2026-11-01", type: "income", category: "income", note: "Salary — Maya (teacher)", amount: 4850, who: "Maya" },
    { id: "t02", date: "2026-11-01", type: "income", category: "income", note: "Salary — Daniel (engineer)", amount: 3900, who: "Daniel" },
    { id: "t03", date: "2026-11-01", type: "expense", category: "housing", note: "November rent", amount: 1850, who: "Maya" },
    { id: "t32", date: "2026-11-02", type: "expense", category: "savings", note: "Transfer to emergency fund", amount: 1200, who: "Maya" },
    { id: "t04", date: "2026-11-02", type: "expense", category: "groceries", note: "Weekly shop — GreenMart", amount: 214.60, who: "Maya" },
    { id: "t05", date: "2026-11-03", type: "expense", category: "transport", note: "Fuel — Shell station", amount: 58.40, who: "Daniel" },
    { id: "t06", date: "2026-11-04", type: "expense", category: "dining", note: "Pizza night with the kids", amount: 46.90, who: "Maya" },
    { id: "t07", date: "2026-11-05", type: "expense", category: "health", note: "Gym membership — FitLife", amount: 45.00, who: "Daniel" },
    { id: "t08", date: "2026-11-06", type: "expense", category: "kids", note: "Sofia's school books", amount: 62.30, who: "Maya" },
    { id: "t09", date: "2026-11-07", type: "expense", category: "groceries", note: "Farmers market", amount: 84.15, who: "Maya" },
    { id: "t10", date: "2026-11-08", type: "expense", category: "insurance", note: "Car insurance — monthly", amount: 145.00, who: "Daniel" },
    { id: "t11", date: "2026-11-09", type: "expense", category: "entertainment", note: "Cinema — family movie", amount: 38.00, who: "Daniel" },
    { id: "t12", date: "2026-11-10", type: "expense", category: "utilities", note: "Internet — Fiber 200", amount: 79.00, who: "Daniel" },
    { id: "t13", date: "2026-11-11", type: "expense", category: "groceries", note: "Weekly shop — GreenMart", amount: 198.75, who: "Maya" },
    { id: "t14", date: "2026-11-12", type: "income", category: "income", note: "Freelance design — Maya", amount: 620.00, who: "Maya" },
    { id: "t15", date: "2026-11-12", type: "expense", category: "health", note: "Pharmacy — Leo's vitamins", amount: 28.40, who: "Maya" },
    { id: "t16", date: "2026-11-13", type: "expense", category: "dining", note: "Lunch out — Daniel", amount: 24.50, who: "Daniel" },
    { id: "t17", date: "2026-11-14", type: "expense", category: "transport", note: "Metro cards top-up", amount: 96.00, who: "Daniel" },
    { id: "t18", date: "2026-11-15", type: "expense", category: "utilities", note: "Electricity bill", amount: 132.40, who: "Daniel" },
    { id: "t19", date: "2026-11-16", type: "expense", category: "household", note: "Cleaning supplies + light bulbs", amount: 54.20, who: "Maya" },
    { id: "t20", date: "2026-11-17", type: "expense", category: "groceries", note: "Weekly shop — GreenMart", amount: 176.30, who: "Maya" },
    { id: "t21", date: "2026-11-18", type: "expense", category: "utilities", note: "Water bill", amount: 48.60, who: "Daniel" },
    { id: "t22", date: "2026-11-19", type: "expense", category: "kids", note: "Leo's football boots", amount: 74.99, who: "Maya" },
    { id: "t23", date: "2026-11-20", type: "expense", category: "utilities", note: "Phone plan — family", amount: 110.00, who: "Daniel" },
    { id: "t24", date: "2026-11-21", type: "expense", category: "dining", note: "Anniversary dinner", amount: 86.00, who: "Daniel" },
    { id: "t25", date: "2026-11-22", type: "expense", category: "clothing", note: "Winter jackets for the kids", amount: 118.50, who: "Maya" },
    { id: "t26", date: "2026-11-23", type: "expense", category: "groceries", note: "Weekly shop — GreenMart", amount: 203.45, who: "Maya" },
    { id: "t27", date: "2026-11-24", type: "expense", category: "health", note: "Dentist check-up — Sofia", amount: 95.00, who: "Maya" },
    { id: "t28", date: "2026-11-25", type: "expense", category: "insurance", note: "Home insurance — monthly", amount: 210.00, who: "Daniel" },
    { id: "t29", date: "2026-11-26", type: "expense", category: "entertainment", note: "Streaming + board game", amount: 47.50, who: "Sofia" },
    { id: "t30", date: "2026-11-26", type: "income", category: "income", note: "Savings interest", amount: 18.20, who: "Maya" },
    { id: "t31", date: "2026-11-27", type: "expense", category: "transport", note: "Fuel — Shell station", amount: 61.75, who: "Daniel" },
    { id: "t33", date: "2026-11-03", type: "expense", category: "transport", note: "Car loan payment — November", amount: 212, who: "Daniel" }
  ],
  bills: [
    { id: "b01", name: "Rent", day: 1, amount: 1850, category: "housing", paid: true },
    { id: "b02", name: "Car insurance", day: 8, amount: 145, category: "insurance", paid: true },
    { id: "b03", name: "Internet — Fiber 200", day: 10, amount: 79, category: "utilities", paid: true },
    { id: "b04", name: "Electricity", day: 15, amount: 132.40, category: "utilities", paid: true },
    { id: "b05", name: "Water", day: 18, amount: 48.60, category: "utilities", paid: true },
    { id: "b06", name: "Phone plan — family", day: 20, amount: 110, category: "utilities", paid: true },
    { id: "b07", name: "Home insurance", day: 25, amount: 210, category: "insurance", paid: true },
    { id: "b08", name: "Gym — FitLife", day: 5, amount: 45, category: "health", paid: true },
    { id: "b09", name: "Streaming bundle", day: 12, amount: 32, category: "entertainment", paid: true },
    { id: "b10", name: "Car loan", day: 3, amount: 212, category: "transport", paid: true }
  ],
  // The household's one loan. Its $212 monthly payment is bill b10
  // above and transaction t33 below, so the ledger stays honest.
  debts: [
    { id: "d01", name: "Family car loan", balance: 6400, apr: 6.9, payment: 212, note: "2021 sedan, bought March 2024 — $212 a month, due on the 3rd" }
  ],
  // Digital subscriptions, separate from the fixed bills above: small
  // monthly charges that are easy to forget. Paused ones cost nothing
  // until they are switched back on.
  subscriptions: [
    { id: "s01", name: "StreamFlix", cost: 15.99, day: 3, active: true, note: "Family plan, 4 screens" },
    { id: "s02", name: "MusicFlow", cost: 10.99, day: 7, active: true, note: "Family plan" },
    { id: "s03", name: "CloudDrive 2 TB", cost: 9.99, day: 11, active: true, note: "Photos + school files" },
    { id: "s04", name: "GamePass", cost: 14.99, day: 15, active: true, note: "Daniel + Leo" },
    { id: "s05", name: "NewsDaily", cost: 6.00, day: 21, active: true, note: "Maya's morning paper" },
    { id: "s06", name: "KidsLearn", cost: 12.00, day: 9, active: true, note: "Sofia & Leo, maths + reading" },
    { id: "s07", name: "PhotoPrints", cost: 8.50, day: 26, active: false, note: "Paused since September" }
  ],
  goals: [
    { id: "g01", name: "Emergency fund", target: 10000, saved: 6400, due: "", note: "6 months of essentials" },
    { id: "g02", name: "Summer holiday — coast trip", target: 2500, saved: 1150, due: "2027-07", note: "July 2027, 4 tickets + stay" },
    { id: "g03", name: "New family car", target: 8000, saved: 2300, due: "2027-12", note: "Trade in the old sedan" },
    { id: "g04", name: "Kids' education fund", target: 5000, saved: 900, due: "2030-06", note: "Sofia & Leo, started Oct 2026" }
  ],
  history: [
    { month: "2026-06", income: 9388, spent: 6840 },
    { month: "2026-07", income: 9450, spent: 7210 },
    { month: "2026-08", income: 9388, spent: 6590 },
    { month: "2026-09", income: 10120, spent: 7400 },
    { month: "2026-10", income: 9388, spent: 6980 }
  ],
  // Per-category spending for the months before day-by-day records began.
  // Each month's categories add up to that month's spent total above.
  historyDetail: {
    "2026-06": { housing: 1850, groceries: 950, utilities: 470, transport: 420, dining: 340, entertainment: 220, health: 280, kids: 330, clothing: 180, household: 245, insurance: 355, savings: 1200 },
    "2026-07": { housing: 1850, groceries: 1100, utilities: 480, transport: 390, dining: 370, entertainment: 250, health: 350, kids: 390, clothing: 210, household: 265, insurance: 355, savings: 1200 },
    "2026-08": { housing: 1850, groceries: 965, utilities: 450, transport: 380, dining: 310, entertainment: 190, health: 240, kids: 270, clothing: 160, household: 220, insurance: 355, savings: 1200 },
    "2026-09": { housing: 1850, groceries: 1160, utilities: 480, transport: 450, dining: 400, entertainment: 250, health: 330, kids: 400, clothing: 220, household: 305, insurance: 355, savings: 1200 },
    "2026-10": { housing: 1850, groceries: 1100, utilities: 450, transport: 410, dining: 370, entertainment: 220, health: 280, kids: 330, clothing: 190, household: 225, insurance: 355, savings: 1200 }
  }
};
