// PriceProof deal modal — loads only when a deal is opened (dynamic import
// from ui.js). The price-history chart lives in chart.js and loads here too.
const MODAL_CSS = ".modal{position:fixed;inset:0;background:rgba(10,15,25,.55);display:flex;align-items:flex-start;justify-content:center;padding:18px 12px;z-index:50;overflow:auto}.sheet{background:#fff;border-radius:12px;max-width:980px;width:100%;padding:20px 24px;position:relative}.sheet h2{margin:0 26px 6px 0;font-size:24px;line-height:1.3}.x{position:absolute;top:10px;right:12px;font-size:22px;border:0;background:none;cursor:pointer}.sheet .big{font-size:34px;font-weight:800}.sheet .callout{display:inline-block;background:#dcf5e3;color:#0a7a3d;font-weight:800;font-size:16px;padding:4px 12px;border-radius:8px;margin-left:8px}.sheet canvas{width:100%;height:220px;border:1px solid #dfe3ea;border-radius:8px;background:#fbfcfe}.sheet table{margin-top:12px;font-size:15px}.sheet .promo{background:#fff8e1;border:1px solid #f0dc9a;border-radius:8px;padding:10px 12px;font-size:15px;margin-top:12px}.sheet p{font-size:15px}@media (max-width:640px){.sheet{padding:16px}.sheet h2{font-size:20px}.sheet .big{font-size:28px}}";
export function showModal(d, META, H, ctx) {
  if (!document.querySelector("#modal-css")) {
    const st = document.createElement("style");
    st.id = "modal-css"; st.textContent = MODAL_CSS;
    document.head.appendChild(st);
  }
  const sheet = document.querySelector("#sheet");
  const b = H.best(d), cheap = H.cheapest(d), v = H.verdictOf(d);
  const sorted = d.offers.slice().sort((a, c) => a.price - c.price);
  let rows = "";
  sorted.forEach((o) => {
    const tag = o.price === b ? '<span class="best">' + H.STAR + ' Best price</span>' : "+" + H.money(o.price - b);
    const col = { Amazon: "#8a4b00", Walmart: "#0057b8", Target: "#c00", BestBuy: "#003da5", BHPhoto: "#111", Newegg: "#c63", Costco: "#8c1d18", HomeDepot: "#e8590c", Dell: "#007db8", Samsung: "#1428a0", Lenovo: "#e2231a", Apple: "#111", REI: "#2e7d32", Lowes: "#004990", MicroCenter: "#006341", Adorama: "#d71920", Woot: "#558b2f", Nike: "#111" }[o.store.replace(/[^A-Za-z]/g, "")] || "#444";
    rows += "<tr><td>" + '<span class="storechip" style="background:' + col + '">' + H.esc(o.store) + "</span>" + "</td><td><b>" + H.money(o.price) + "</b></td><td>" + tag + "</td>" +
      '<td><a href="' + H.esc(o.url) + '" target="_blank" rel="noopener">View at ' + H.esc(o.store) + " →</a></td></tr>";
  });
  let html = '<button class="x" id="closeModal" aria-label="Close">×</button>' +
    '<h2 id="sheetTitle">' + H.esc(d.name) + "</h2>" +
    '<div><span class="verdict v-' + v + '">' + H.VERDICT_LABEL[v] + '</span> <span class="cat">' + H.esc(d.cat) + (d.cyber ? " · Cyber Monday live" : "") + "</span></div>" +
    '<p><span class="big">' + H.money(b) + "</span>";
  if (d.msrp > b) html += ' <span class="was">' + H.money(d.msrp) + "</span>";
  if (H.pctList(d) > 0) html += ' <span class="off">−' + H.pctList(d) + "% vs list</span>";
  if (H.pct90(d) > 0) html += ' <span class="off90">· −' + H.pct90(d) + "% vs 90-day avg " + H.money(d.street) + " · All-time low " + H.money(d.atl) + "</span>";
  else if (b > d.street) html += ' <span class="over90">· +$' + (b - d.street).toFixed(2).replace(/\.00$/, "") + " over 90-day avg " + H.money(d.street) + " · All-time low " + H.money(d.atl) + "</span>";
  else html += ' <span class="off90">· vs 90-day avg ' + H.money(d.street) + " · All-time low " + H.money(d.atl) + "</span>";
  if (v === "new-low") html += '<span class="callout">' + H.money(b) + " · ALL-TIME LOW</span>";
  html += "</p>" +
    '<canvas id="histChart" width="920" height="220"></canvas>' +
    "<table><thead><tr><th>Store</th><th>Price</th><th>vs best</th><th>Link</th></tr></thead><tbody>" +
    rows + "</tbody></table>";
  if (d.code) html += '<div class="promo"><b>Code ' + H.esc(d.code) + ":</b> extra " + H.money(b - d.net) + " off at checkout · <b>Net " + H.money(d.net) + "</b> · " + H.esc(d.ship) + " · Ends " + H.esc(d.ends) + "</div>";
  else html += '<div class="promo"><b>No code needed.</b> ' + H.esc(d.ship) + " · Ends " + H.esc(d.ends) + "</div>";
  html += "<p><b>Terms:</b> Price via " + H.esc(d.source) + " · Checked " + H.esc(META.checked) + ". Confirm the price at checkout — prices change fast.</p>" +
    "<p>" + H.esc(d.note) + "</p>" +
    '<p><a class="btn" href="' + H.esc(cheap.url) + '" target="_blank" rel="noopener">View at ' + H.esc(cheap.store) + " →</a> " +
    '<button class="btn star' + (ctx.isSaved(d.id) ? " saved" : "") + '" data-save="' + d.id + '">' + (ctx.isSaved(d.id) ? H.STAR + " Saved" : "Save to shortlist") + "</button></p>";
  sheet.innerHTML = html;
  document.querySelector("#closeModal").addEventListener("click", ctx.onClose);
  import("./chart.js").then((chart) => {
    const canvas = document.querySelector("#histChart");
    if (canvas) { chart.drawHistory(canvas, d.hist, d.msrp, d.street); canvas.dataset.drawn = "1"; }
  });
}
