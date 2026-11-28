// drawHistory — lazy-loaded price-history line chart (canvas, no library).
// hist is [[date, price], ...] in date order. list is the list price and
// street the 90-day average; both draw as labelled dashed reference lines.
// Y ticks are round numbers (nice steps), never odd values from padding.
export function drawHistory(canvas, hist, list, street) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, padL = 52, padR = 14, padT = 16, padB = 24;
  const prices = hist.map((h) => h[1]);
  let lo = Math.min(...prices), hi = Math.max(...prices);
  if (list !== undefined) { lo = Math.min(lo, list); hi = Math.max(hi, list); }
  if (street !== undefined) { lo = Math.min(lo, street); hi = Math.max(hi, street); }
  if (hi === lo) { hi = lo + 1; }
  const span = hi - lo, pad = span * 0.08;
  lo -= pad; hi += pad;
  // Nice round step so ticks land on $400, $300, $200, $150-style values.
  const rawStep = (hi - lo) / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  let step = mag;
  for (const m of [1, 2, 2.5, 5, 10]) { if (m * mag >= rawStep) { step = m * mag; break; } }
  const X = (i) => padL + (i / (hist.length - 1)) * (W - padL - padR);
  const Y = (p) => padT + (1 - (p - lo) / (hi - lo)) * (H - padT - padB);
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = "#e3e7ee"; ctx.lineWidth = 1;
  ctx.fillStyle = "#5b6472"; ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "left";
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    const y = Y(v);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    ctx.fillText("$" + Math.round(v), 4, y + 4);
  }
  // Dashed reference lines with labels at their right end.
  const refYs = [];
  const dashed = (value, color, label) => {
    const y = Y(value);
    refYs.push(y);
    ctx.save();
    ctx.setLineDash([6, 4]); ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = color; ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(label, W - padR - 4, y - 6 < 12 ? y + 16 : y - 6);
    ctx.textAlign = "left";
  };
  if (list !== undefined) dashed(list, "#8a5a00", "List $" + list);
  if (street !== undefined) dashed(street, "#b3261e", "90-day avg $" + street);
  ctx.strokeStyle = "#0b5fff"; ctx.lineWidth = 2.5; ctx.beginPath();
  hist.forEach((h, i) => { if (i === 0) ctx.moveTo(X(i), Y(h[1])); else ctx.lineTo(X(i), Y(h[1])); });
  ctx.stroke();
  hist.forEach((h, i) => {
    ctx.beginPath(); ctx.arc(X(i), Y(h[1]), 4, 0, Math.PI * 2);
    ctx.fillStyle = i === hist.length - 1 ? "#0a7a3d" : "#0b5fff"; ctx.fill();
    ctx.fillStyle = "#1c2333"; ctx.font = "bold 12px system-ui, sans-serif";
    const lx = Math.max(padL, Math.min(W - 52, X(i) - 14));
    let ly = Y(h[1]) - 9 < 12 ? Y(h[1]) + 18 : Y(h[1]) - 9;
    // A label just above its point can sit on a dashed reference line
    // (e.g. $209.99 under the $229.99 average); drop it below the point
    // instead when a reference line crosses the label's glyph band.
    if (refYs.some((ry) => ry > ly - 12 && ry < ly + 1) && Y(h[1]) + 30 < H - padB) ly = Y(h[1]) + 18;
    ctx.fillText("$" + h[1], lx, ly);
    ctx.fillStyle = "#5b6472"; ctx.font = "11px system-ui, sans-serif";
    if (i === hist.length - 1) { ctx.textAlign = "right"; ctx.fillText(h[0].slice(5), W - 6, H - 7); }
    else { ctx.textAlign = "center"; ctx.fillText(h[0].slice(5), X(i), H - 7); }
    ctx.textAlign = "left";
  });
}
