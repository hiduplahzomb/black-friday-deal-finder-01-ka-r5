# black-friday-deal-finder-01-ka-r5

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/hiduplahzomb/black-friday-deal-finder-01-ka-r5/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/hiduplahzomb/black-friday-deal-finder-01-ka-r5/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

PriceProof — a static Black Friday & Cyber Monday price-truth auditor with 298 real deals price-checked on 28 November 2026 across 18 stores (Amazon, Walmart, Target, Best Buy, B&H Photo, Newegg, Costco, Home Depot, Dell, Samsung, Lenovo, Apple, REI, Lowe's, Micro Center, Adorama, Woot, Nike). Every deal shows its sale price, list price, 90-day average street price, all-time low, a dated price history, an honest verdict (new low, strong deal, routine sale, or fake sale — skip), and a link to the store. 71 deals are compared across stores (every spread $10.04–$120), 35 fake sales are flagged — each claims 30–39% off list while selling at or above the 90-day average — and 37 deals carry a promo code with a net price after the code. Search, category/store/discount/budget filters, quick picks, a shortlist saved in the browser, a dense ledger table view, and a detail modal with a price-history chart (list and 90-day-average reference lines) and a per-store comparison. First load is 4.0 KiB gzip-9: the app shell loads the catalog and UI lazily, so the 298-deal catalog costs nothing up front. No build step, no network requests: plain HTML, CSS and JavaScript under `app/`.

## Run it

```sh
node main.ts
```

Serve `app/` with any static server (for example `python3 -m http.server --directory app`) and open `index.html`. To build the entry output: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2wgaefze&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
