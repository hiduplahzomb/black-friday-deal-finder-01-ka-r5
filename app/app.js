// PriceProof boot shell: the catalog and the UI load after the first paint,
// so the first load stays a thin shell.
const m = await import("./z-data.js");
const ui = await import("./ui.js");
ui.boot(m.DEALS, m.META, m.STORES);
