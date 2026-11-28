// PriceProof UI — render, search, filters, shortlist, ledger view.
// Deals arrive from z-data.js (via app.js); nothing is fetched from the network.
// The deal modal lives in modal.js and loads only when a deal is opened.
export function boot(DEALS, META, STORES) {
const $ = (s) => document.querySelector(s);
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const slug = (s) => s.replace(/[^A-Za-z]/g, "");
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 5.9 6.5.9-4.7 4.5 1.1 6.4L12 17.2l-5.7 3.1 1.1-6.4L2.7 9.4l6.5-.9Z" fill="currentColor"/></svg>';
const WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 23 21H1Z" fill="currentColor"/><path d="M11 8h2v6.5h-2zM11 16.8h2V19h-2z" fill="#fff"/></svg>';
// Star/warning are inline SVG, not star/warning characters: the Linux Chromium
// font here has no glyphs for them (they rendered as tofu boxes).
const VERDICT_LABEL = { "new-low": STAR + " NEW LOW", strong: "Strong deal", routine: "Routine sale", inflated: WARN + " FAKE SALE — SKIP" };
const best = (d) => Math.min.apply(null, d.offers.map((o) => o.price));
const cheapest = (d) => d.offers.reduce((a, o) => (o.price < a.price ? o : a), d.offers[0]);
const pctList = (d) => Math.round((1 - best(d) / d.msrp) * 100);
const pct90 = (d) => Math.round((1 - best(d) / d.street) * 100);
// Verdict rule (honest by construction, from the price data only):
// NEW LOW: price equals the all-time low AND the cut is deep — 40%+ off list
// and 15%+ below the 90-day average street price. Routine sale: a small cut
// (under 13% off list), or a price above its all-time low with a cut under
// 20%, or the same all-time-low price already seen earlier in the sale with
// a cut under 30%. Strong deal: a real cut that is neither. Inflated
// verdicts are never upgraded.
const verdictOf = (d) => {
  if (d.verdict === "inflated") return "inflated";
  const b = best(d);
  if (b === d.atl && pctList(d) >= 40 && pct90(d) >= 15) return "new-low";
  const repeat = d.hist.slice(0, -1).some((h) => h[1] === b);
  if (pctList(d) < 13 || (b > d.atl && pctList(d) < 20) || (repeat && b === d.atl && pctList(d) < 30)) return "routine";
  return "strong";
};
const savedAmt = (d) => d.msrp - best(d);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const H = { money, esc, verdictOf, pctList, pct90, best, cheapest, STAR, WARN, VERDICT_LABEL };

const state = { q: "", cat: "", store: "", disc: "", budget: "", sort: "featured", chip: "all", hideBad: false, hideRoutine: false, view: "grid", shortOnly: false };
let shortlist = new Set([]);
try { shortlist = new Set(JSON.parse(localStorage.getItem("pp-shortlist") || "[]")); } catch (e) { shortlist = new Set([]); }

const PILLS = [["all", "All"], ["new-low", "New lows"], ["multi", "Multi-store"], ["cyber", "Cyber Monday"], ["under100", "Under $100"], ["inflated", WARN + " Fake sale — skip"]];

function initControls() {
  const catSel = $("#cat"), storeSel = $("#store");
  Array.from(new Set(DEALS.map((d) => d.cat))).sort().forEach((c) => catSel.add(new Option(c, c)));
  STORES.forEach((s) => storeSel.add(new Option(s, s)));
  $("#pills").innerHTML = PILLS.map((p) => '<button class="pill' + (p[0] === state.chip ? " on" : "") + '" data-chip="' + p[0] + '">' + p[1] + "</button>").join("") +
    '<span class="spacer"></span>' +
    '<label class="chk"><input type="checkbox" id="hideBad"> Hide fake sales</label>' +
    '<label class="chk"><input type="checkbox" id="hideRoutine"> Hide routine</label>' +
    '<button id="shortBtn" class="btn short">' + STAR + ' Shortlist (<span id="shortCount">0</span>) · save <span id="shortSave">$0</span></button>' +
    '<button id="clearBtn" class="btn">Clear filters</button>';
  const params = new URLSearchParams(location.search);
  if (params.get("q")) state.q = params.get("q");
  if (params.get("chip")) state.chip = params.get("chip");
  if (params.get("view")) state.view = params.get("view");
  if (params.get("cat")) state.cat = params.get("cat");
  if (params.get("store")) state.store = params.get("store");
  if (params.get("sort")) state.sort = params.get("sort");
  if (params.get("short")) state.shortOnly = true;
  $("#q").value = state.q; $("#cat").value = state.cat; $("#store").value = state.store;
  $("#sort").value = state.sort;
  $("#q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
  $("#cat").addEventListener("change", (e) => { state.cat = e.target.value; render(); });
  $("#store").addEventListener("change", (e) => { state.store = e.target.value; render(); });
  $("#disc").addEventListener("change", (e) => { state.disc = e.target.value; render(); });
  $("#budget").addEventListener("change", (e) => { state.budget = e.target.value; render(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  document.querySelectorAll(".pill").forEach((p) => p.addEventListener("click", () => {
    state.chip = p.dataset.chip;
    document.querySelectorAll(".pill").forEach((x) => x.classList.toggle("on", x === p));
    render();
  }));
  document.querySelectorAll(".pill").forEach((x) => x.classList.remove("on"));
  document.querySelector('.pill[data-chip="' + state.chip + '"]')?.classList.add("on");
  $("#viewBtn").textContent = state.view === "grid" ? "Table" : "Cards";
  $("#viewBtn").addEventListener("click", () => {
    state.view = state.view === "grid" ? "table" : "grid";
    $("#viewBtn").textContent = state.view === "grid" ? "Table" : "Cards";
    render();
  });
  $("#filterBtn").addEventListener("click", (e) => {
    const c = $("#controls"); c.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", c.classList.contains("open"));
  });
  $("#hideBad").addEventListener("change", (e) => { state.hideBad = e.target.checked; render(); });
  $("#hideRoutine").addEventListener("change", (e) => { state.hideRoutine = e.target.checked; render(); });
  $("#shortBtn").addEventListener("click", () => { state.shortOnly = !state.shortOnly; render(); });
  $("#clearBtn").addEventListener("click", () => {
    state.q = ""; state.cat = ""; state.store = ""; state.disc = ""; state.budget = "";
    state.sort = "featured"; state.chip = "all"; state.hideBad = false; state.hideRoutine = false; state.shortOnly = false;
    $("#q").value = ""; $("#cat").value = ""; $("#store").value = ""; $("#disc").value = ""; $("#budget").value = ""; $("#sort").value = "featured";
    $("#hideBad").checked = false; $("#hideRoutine").checked = false;
    document.querySelectorAll(".pill").forEach((x) => x.classList.toggle("on", x.dataset.chip === "all"));
    render();
  });
  $("#stat-deals").textContent = DEALS.length;
  $("#stat-low").textContent = DEALS.filter((d) => verdictOf(d) === "new-low").length;
  $("#stat-bad").textContent = DEALS.filter((d) => verdictOf(d) === "inflated").length;
  if (params.get("deal")) openModal(params.get("deal"));
}

function filtered() {
  let list = DEALS.slice();
  const q = state.q.trim().toLowerCase();
  if (q) list = list.filter((d) => (d.name + " " + d.cat + " " + d.offers.map((o) => o.store).join(" ")).toLowerCase().includes(q));
  if (state.cat) list = list.filter((d) => d.cat === state.cat);
  if (state.store) list = list.filter((d) => d.offers.some((o) => o.store === state.store));
  if (state.disc) list = list.filter((d) => pctList(d) >= +state.disc);
  if (state.budget) list = list.filter((d) => best(d) < +state.budget);
  if (state.chip === "new-low") list = list.filter((d) => verdictOf(d) === "new-low");
  if (state.chip === "multi") list = list.filter((d) => d.offers.length >= 2);
  if (state.chip === "cyber") list = list.filter((d) => d.cyber);
  if (state.chip === "under100") list = list.filter((d) => best(d) < 100);
  if (state.chip === "inflated") list = list.filter((d) => verdictOf(d) === "inflated");
  if (state.hideBad) list = list.filter((d) => verdictOf(d) !== "inflated");
  if (state.hideRoutine) list = list.filter((d) => verdictOf(d) !== "routine");
  if (state.shortOnly) list = list.filter((d) => shortlist.has(d.id));
  if (state.sort === "price-asc") list.sort((a, b) => best(a) - best(b));
  if (state.sort === "price-desc") list.sort((a, b) => best(b) - best(a));
  if (state.sort === "disc") list.sort((a, b) => pctList(b) - pctList(a));
  if (state.sort === "save") list.sort((a, b) => savedAmt(b) - savedAmt(a));
  return list;
}

const STORE_COLORS = { Amazon: "#8a4b00", Walmart: "#0057b8", Target: "#c00", BestBuy: "#003da5", BHPhoto: "#111", Newegg: "#c63", Costco: "#8c1d18", HomeDepot: "#e8590c", Dell: "#007db8", Samsung: "#1428a0", Lenovo: "#e2231a", Apple: "#111", REI: "#2e7d32", Lowes: "#004990", MicroCenter: "#006341", Adorama: "#d71920", Woot: "#558b2f", Nike: "#111" };
function storeChip(store) { return '<span class="storechip" style="background:' + (STORE_COLORS[slug(store)] || "#444") + '">' + esc(store) + "</span>"; }

// Range bar: the blue dot sits exactly where Now falls on [ATL .. List];
// the dark tick is the 90-day average, labelled in the row below the bar.
function rangeBar(d) {
  const lo = Math.min(d.atl, best(d)), hi = Math.max(d.msrp, d.street);
  let inner;
  if (hi <= lo) {
    inner = '<i style="left:50%"></i><i class="avg" style="left:50%"></i><b style="left:50%"></b>';
  } else {
    const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100));
    const dot = Math.max(4, Math.min(96, pos(best(d))));
    inner = '<i style="left:' + pos(d.atl) + '%"></i><i class="avg" style="left:' + pos(d.street) + '%"></i>' +
      '<b style="left:' + dot + '%"></b>';
  }
  return '<div class="range" title="All-time low ' + money(d.atl) + " · now " + money(best(d)) + " · 90-day avg " + money(d.street) + " · list " + money(d.msrp) + '">' + inner + "</div>" +
    '<div class="rangelabels"><span>Low ' + money(d.atl) + '</span><span class="avg">90d avg ' + money(d.street) + "</span><span>List " + money(d.msrp) + "</span></div>";
}

function priceLine(d) {
  const b = best(d), p = pctList(d), p90 = pct90(d);
  let vs;
  if (verdictOf(d) === "inflated") vs = '<span class="over90">+$' + (b - d.street).toFixed(2).replace(/\.00$/, "") + " vs 90-day avg</span>";
  else if (p90 > 0) vs = '<span class="off90">−' + p90 + "% vs 90-day avg</span>";
  else vs = '<span class="off90">0% vs 90-day avg</span>';
  return '<div class="prices"><span class="now">' + money(b) + '</span><span class="was">' + money(d.msrp) + '</span>' +
    '<span class="off">−' + p + "% list</span>" + vs + "</div>";
}

function cardHTML(d) {
  const b = best(d), cheap = cheapest(d), multi = d.offers.length >= 2, v = verdictOf(d);
  let strip = "";
  if (multi) {
    const sorted = d.offers.slice().sort((a, c) => a.price - c.price);
    const rows = sorted.slice(0, 2).map((o) => {
      const diff = o.price - b;
      const tag = diff === 0
        ? '<span class="best">' + STAR + ' Best price</span>'
        : '<span class="diff">+' + money(diff) + " vs best</span>";
      return '<div class="mrow"><span>' + storeChip(o.store) + " " + money(o.price) + "</span>" + tag + "</div>";
    }).join("");
    const rest = sorted.slice(2).map((o) => esc(o.store) + " " + money(o.price)).join(" · ");
    strip = '<div class="multistrip">' + rows + (rest ? '<div class="also">Also: ' + rest + "</div>" : "") + "</div>";
  }
  const code = d.code ? '<span class="codepill">CODE ' + esc(d.code) + " · Net " + money(d.net) + "</span>" : "";
  const why = v === "inflated"
    ? '<div class="also">Skip: ' + money(b) + " is $" + (b - d.street).toFixed(2).replace(/\.00$/, "") + " above its 90-day avg.</div>"
    : "";
  const src = '<div class="also">via ' + esc(d.source) + " · 13:30 UTC</div>";
  return '<article class="card' + (v === "inflated" ? " bad" : "") + '">' +
    '<div class="toprow"><span class="cat">' + esc(d.cat) + (d.cyber ? " · Cyber" : "") + "</span>" + (multi ? "" : storeChip(cheap.store)) + '<span class="verdict v-' + v + '">' + VERDICT_LABEL[v] + "</span></div>" +
    '<h3 data-open="' + d.id + '">' + esc(d.name) + "</h3>" +
    priceLine(d) + code + rangeBar(d) + strip + why + src +
    '<div class="actions">' +
    '<a class="btn" href="' + esc(cheap.url) + '" target="_blank" rel="noopener">Shop ' + esc(cheap.store) + " " + money(b) + " →</a>" +
    '<button class="btn" data-open="' + d.id + '">Details</button>' +
    '<button class="btn star' + (shortlist.has(d.id) ? " saved" : "") + '" data-save="' + d.id + '" aria-label="Save to shortlist">' + (shortlist.has(d.id) ? STAR + " Saved" : "Save") + "</button>" +
    "</div></article>";
}

function ledgerHTML(d) {
  const b = best(d), cheap = cheapest(d), v = verdictOf(d), p = pctList(d);
  const sorted = d.offers.slice().sort((a, c) => a.price - c.price);
  const highest = sorted[sorted.length - 1];
  const vs2 = sorted.length > 1
    ? storeChip(cheap.store) + " <b>" + money(b) + "</b> · highest " + money(highest.price) + " (+" + money(highest.price - b) + ")"
    : storeChip(cheap.store) + " <b>" + money(b) + "</b> · only store";
  const vs90 = verdictOf(d) === "inflated"
    ? '<span class="over90">+$' + (b - d.street).toFixed(2).replace(/\.00$/, "") + "</span>"
    : (pct90(d) > 0 ? "−" + pct90(d) + "%" : "0%");
  const rowClass = v === "inflated" ? ' class="bad"' : (v === "new-low" ? ' class="low"' : "");
  return "<tr" + rowClass + '><td class="dealname"><a href="#" data-open="' + d.id + '">' + esc(d.name) + "</a>" +
    '<br><span class="also">via ' + esc(d.source) + " · 13:30 UTC</span>" +
    (d.code ? '<br><span class="codepill">CODE ' + esc(d.code) + " · Net " + money(d.net) + "</span>" : "") + "</td><td>" + vs2 + "</td>" +
    "<td><b>" + money(b) + "</b><br><span class=\"also\">List " + money(d.msrp) + " · −" + p + "%</span></td><td>" + money(d.street) + " / " + money(d.atl) + "</td>" +
    "<td>" + vs90 + "</td><td><span class=\"verdict v-" + v + "\">" + VERDICT_LABEL[v] + "</span></td>" +
    '<td><a href="' + esc(cheap.url) + '" target="_blank" rel="noopener">' + esc(cheap.store) + " →</a></td>" +
    '<td><button class="btn star' + (shortlist.has(d.id) ? " saved" : "") + '" data-save="' + d.id + '">' + (shortlist.has(d.id) ? STAR : "+") + "</button></td></tr>";
}

function filterActive() {
  return state.q || state.cat || state.store || state.disc || state.budget ||
    state.chip !== "all" || state.hideBad || state.hideRoutine || state.shortOnly;
}
function filterDesc() {
  if (state.shortOnly) return "Shortlist";
  if (state.q) return "“" + state.q + "”";
  if (state.cat) return state.cat;
  if (state.chip === "new-low") return "New lows";
  if (state.chip === "multi") return "Multi-store";
  if (state.chip === "inflated") return "Fake-sale traps";
  if (state.chip === "cyber") return "Cyber Monday";
  if (state.chip === "under100") return "Under $100";
  if (state.store) return state.store;
  return "Filtered";
}

function render() {
  const list = filtered();
  const grid = $("#grid"), wrap = $("#tableWrap");
  grid.hidden = state.view !== "grid"; wrap.hidden = state.view !== "table";
  if (state.view === "grid") grid.innerHTML = list.map(cardHTML).join("");
  else $("#ledgerBody").innerHTML = list.map(ledgerHTML).join("");
  $("#empty").hidden = list.length > 0;
  const multi = list.filter((d) => d.offers.length >= 2).length;
  const traps = list.filter((d) => verdictOf(d) === "inflated").length;
  if (filterActive()) {
    $("#count").innerHTML = "";
    $("#activeFilters").innerHTML = '<span class="filt">Filtered: ' + esc(filterDesc()) + " · <b>" + list.length + "</b> of " + DEALS.length + " deals · <b>" + multi + "</b> multi-store · <b>" + traps + "</b> fake-sale traps caught</span>";
  } else {
    $("#count").innerHTML = "<b>" + list.length + "</b> of " + DEALS.length + " deals · <b>" + multi + "</b> compared across stores";
    $("#activeFilters").textContent = "";
  }
  const n = shortlist.size, save = Array.from(shortlist).reduce((s, id) => { const d = DEALS.find((x) => x.id === id); return s + (d ? savedAmt(d) : 0); }, 0);
  $("#shortCount").textContent = n; $("#shortSave").textContent = money(save);
  $("#shortBtn").style.fontWeight = state.shortOnly ? "800" : "600";
  const bar = $("#stickyBar");
  bar.hidden = n === 0;
  $("#stickyCount").textContent = n; $("#stickySave").textContent = money(save);
}

async function openModal(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) return;
  const mod = await import("./modal.js");
  mod.showModal(d, META, H, { isSaved: (x) => shortlist.has(x), onClose: () => { $("#modal").hidden = true; $("#sheet").innerHTML = ""; } });
  $("#modal").hidden = false;
}
function closeModal() { $("#modal").hidden = true; $("#sheet").innerHTML = ""; }

document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-open]");
  if (open) { e.preventDefault(); openModal(open.dataset.open); return; }
  const save = e.target.closest("[data-save]");
  if (save) {
    const id = save.dataset.save;
    if (shortlist.has(id)) shortlist.delete(id); else shortlist.add(id);
    try { localStorage.setItem("pp-shortlist", JSON.stringify(Array.from(shortlist))); } catch (err) { /* private mode */ }
    render();
    if (!$("#modal").hidden) openModal(id);
  }
  if (e.target.id === "modal") closeModal();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

initControls();
render();
}
