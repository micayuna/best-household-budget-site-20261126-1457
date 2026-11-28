// Hearth — hand-drawn SVG charts, no library, no network.
// One job: turn household figures into pictures (donut, bars, daily
// trend, savings ring). Every chart reads from state.js only.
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

// Daily spending across one month as a filled area chart, with the
// month's daily average as a dashed line.
function trendSVG(ym) {
  const days = dailySeries(ym);
  const W = 640, H = 190, padL = 44, padB = 26, padT = 12;
  const max = Math.max.apply(null, days.concat([50]));
  const avg = days.reduce(function (s, d) { return s + d; }, 0) / days.length;
  const x = function (i) { return padL + i * (W - padL - 10) / (days.length - 1); };
  const y = function (v) { return (H - padB) - (v / max) * (H - padB - padT); };
  let line = "";
  days.forEach(function (d, i) { line += (i === 0 ? "M" : "L") + x(i).toFixed(1) + "," + y(d).toFixed(1); });
  const area = line + "L" + x(days.length - 1).toFixed(1) + "," + y(0) + "L" + x(0).toFixed(1) + "," + y(0) + "Z";
  const avgY = y(avg).toFixed(1);
  let grid = "";
  [0, 1, 2].forEach(function (k) {
    const gy = (H - padB) - k * (H - padB - padT) / 2;
    grid += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - 10) + '" y2="' + gy + '" stroke="#eee4d2" stroke-width="1"/>';
    grid += '<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="11" fill="#5b6a60">$' + Math.round(max * k / 2) + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Daily spending in ' + monthLabel(ym) + '">' + grid +
    '<path d="' + area + '" fill="#2e7d5b" fill-opacity="0.14"/>' +
    '<path d="' + line + '" fill="none" stroke="#2e7d5b" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<line x1="' + padL + '" y1="' + avgY + '" x2="' + (W - 10) + '" y2="' + avgY + '" stroke="#d96c3f" stroke-width="1.5" stroke-dasharray="6 4"/>' +
    '<text x="' + (W - 12) + '" y="' + (Number(avgY) - 5) + '" text-anchor="end" font-size="11" fill="#d96c3f">daily average ' + money(avg) + '</text>' +
    '<text x="' + padL + '" y="' + (H - 8) + '" font-size="11" fill="#5b6a60">Nov 1</text>' +
    '<text x="' + (W - 10) + '" y="' + (H - 8) + '" text-anchor="end" font-size="11" fill="#5b6a60">Nov ' + days.length + '</text></svg>';
}

// A thin ring showing how far a savings goal has come.
function ringSVG(pct, size, color) {
  const r = size / 2 - 7, cx = size / 2, cy = size / 2, circ = 2 * Math.PI * r;
  const dash = Math.max(pct / 100 * circ, 1);
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + pct + '% saved">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#eee4d2" stroke-width="9"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
    '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="17" font-weight="700" fill="#22312a">' + pct + '%</text></svg>';
}

// Six small bars: one category's spending month by month.
function categoryBarsSVG(series, color) {
  const max = Math.max.apply(null, series.map(function (r) { return r.spent; }).concat([1]));
  const W = 640, H = 150, base = H - 30;
  let bars = "";
  series.forEach(function (r, i) {
    const x = 24 + i * 100;
    const h = Math.max((r.spent / max) * (base - 14), 2);
    bars += '<rect x="' + x + '" y="' + (base - h).toFixed(0) + '" width="52" height="' + h.toFixed(0) + '" rx="4" fill="' + color + '"><title>' + monthLabel(r.month) + ': ' + money(r.spent) + '</title></rect>';
    bars += '<text x="' + (x + 26) + '" y="' + (base - h - 6).toFixed(0) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#22312a">' + money0(r.spent) + '</text>';
    bars += '<text x="' + (x + 26) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#5b6a60">' + monthLabel(r.month).slice(0, 3) + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Spending by month">' + bars + '</svg>';
}
