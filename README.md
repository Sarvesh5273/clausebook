# Clausebook — settlement lab

[**Open the workspace**](https://clausebook-settlement-lab.vercel.app/) · [**Product film (1:20)**](https://clausebook-settlement-lab.vercel.app/watch) · [**Technical walkthrough (2:05)**](https://clausebook-settlement-lab.vercel.app/technical/watch)

Two 500-contract hedges cost **$13.36** each in the recorded Napoli book. Cancel the match before kickoff and the same wallet ends up at **−$163.35 with Under** or **+$86.65 with exact 0–0**. The $250 is a conditional difference between alternatives, not a realized gain.

A read-only, wallet-free Solana prediction-market hedge comparison. The default Napoli fixture reproduces a real public wallet, two contemporaneous Jupiter books, and three different settlement contracts. No account setup, backend, API key, or remote request is needed for the recorded demo.

## Run

Node 22.13+ and npm:

```sh
npm ci
npm run dev
```

Open the Vite URL. Build with `npm run build`; serve with `npm run preview`. `dist/` can be hosted at the root of an HTTPS static site. Use localhost or HTTPS for Web Crypto rule fingerprint checks.

## 60-second judge flow

1. **Napoli vs Club Brugge**, default size **500**. Wallet evidence links the owner, position account and actual fill. The wallet owns 710.18 Napoli-win YES; its original cost including fees is $399.987699.
2. Both scoreless hedges cost $13.359375 at the recorded 2.5¢ asks. A completed 0–0 produces **+$86.65** net P&L either way. Click **Canceled before kickoff**: doing nothing is **−$399.99**, Under **−$163.35**, exact 0–0 **+$86.65**. The exact clauses specify NO, 50–50 and 0–0 respectively. The difference is $250, not a probability estimate.
3. Set **1,000** and inspect depth. Only 536.68 exact-score contracts were available at 2.5¢; the model takes 463.32 at 2.6¢. Set **5,000**: the recorded Under ladder cannot fill 2,230.07 contracts. Partial-fill P&L includes only filled quantity.
4. Switch to **Aston Villa vs Paris SG**. The same public wallet holds 780.79 PSG-win YES; equal 500-contract hedges now cost $21.36. Same settlement engine; different contracts, books and basis.
5. Open **More states → Abandoned after kickoff**. No single payout is justified without knowing the official ruling and whether the outcome was already determined. The app shows the blocking clauses instead of guessing.

## What is recorded? What is live?

- `src/data/books.json`: the three best NO bids retained on each of the original December 8 research reads, with individual UTC receive times. Napoli: 11:21:28.365/370Z; Villa–PSG: 11:21:10.804/11.291Z. Repricing walks **only these retained levels**. The app never invents deeper liquidity. Exact-score and Under are independent hypothetical alternatives, not two simultaneously placed orders.
- `src/data/sources.json`: public owner, actual filled size, cost, fee, fill signature, market identifiers, and full provider rule text archived via Jupiter. `scripts/capture-sources.mjs` records provenance from the open position and fill history. Re-running it is optional, changes the archive, and may fail once positions settle. It does not recapture historical books.
- **Live read** fetches fresh level data and checks the three instruments' identity, open status, and full primary/secondary terms. It remains a time-stamped snapshot; click Refresh for another. It keeps the recorded position and fee assumptions. It does not fall back silently to replay on failure. Late responses cannot overwrite a newly selected fixture or source.
- Both are estimates of a taker buy, not fills. The app does not sign or submit orders. The live view can become unavailable when the market closes or Jupiter denies access; the demo remains self-contained.

## Calculation and limits

### Check a public wallet

The initial Napoli replay always uses the bundled records. **Check a public wallet** reads Jupiter `GET /positions?ownerPubkey=…` (paged) and market-filtered `GET /history`. No key, connection, signature, or transaction is needed. Select one open YES or NO position in any of the six reviewed markets. Its actual side, fractional quantity and wallet-specific basis replace the example; the replay books remain labeled with their original timestamps. Other holdings are excluded. Use **Return to Napoli replay** to reset.

For an on-demand lookup, the app reconciles current-lot buy fills since `openedAt` to `contractsMicro`, `totalCostUsd` and `feesPaidUsd`, checking owner, market, account and side. Earlier closed lots are excluded. Missing fees, unavailable history, partial sells, unreconciled quantities/costs or duplicate fill records suppress P&L. The table then shows gross settlement payouts, with estimated incremental hedge costs separately. NO receives `1 − YES payout`, including the 50–50 case. Limits: 2,000 position rows per lookup and 500 history rows per supported market. A failed/incomplete position read is an error, not “no positions.” Settled holdings are not offered; the bundled replay never expires.

**Second owner checked:** `9yyu6Mj9ob4qehRT2zXCGWX7w9Qu4dkG8NYxzFCTHc3J` held 232.5 PSG YES. Its purchase cost of $118.574999 and fees of $5.276800 reconcile to its [filled buy](https://explorer.solana.com/tx/5CFHWgM64pGSFV8MPdHGY3NomntgAZmU9pgax1rPo48Si6Np3gW6qa2k9GeCMxXDUAjRyEgHHhzRt1W71q8LhdUJ). See [browser evidence](public/evidence/second-wallet.json). While the position is open, **Use second wallet example** makes a fresh read. To repeat the browser proof against a running local site: `CHROME_CHANNEL=chrome node scripts/proof-wallet.mjs` (set `APP_URL` if necessary).

### Contract prevalence and fees

At **11:40:57 UTC on Dec 8, 2026**, we checked every one of the **18** matches in the [official UEFA matchday 6 schedule](https://www.uefa.com/uefachampionsleague/news/02a8-2174c9e9019d-f909a77bd77a-1000--2026-27-champions-league-all-the-league-phase-fixtures-a/). **18** had both open Under 0.5 total goals and exact score 0–0 contracts on Jupiter’s Polymarket fixture pages. **18** had differing reviewed pre-kickoff cancellation clauses: Under pays $0.50 and exact pays $1. Counts retained: 0 same, 0 ambiguous, 0 missing, 0 unavailable. The [per-fixture audit](public/evidence/fixture-audit.json) includes the full rule texts, exact market IDs, hashes and source links. Reproduce with `node scripts/audit-fixtures.mjs` (takes a new snapshot). This is one matchday of similar contract templates. It does not measure cancellation frequency, trade depth, independent demand or user intent; only two fixtures have archived books and interactive support.

The [fee evidence](public/evidence/route-fees.json) maps all four hedge IDs to their Polymarket condition IDs and fee schedules. They have Jupiter order books and are provider `polymarket`. The [Jupiter fee schedule](https://docs.jup.ag/user-docs/trade/predict/fees) applies a **2% builder fee on trade value plus provider taker fees** to this Browse route. The separate sportsbook ticket has no order book and currently no fee. On all four provider records: `feesEnabled=true`, `feeSchedule.rate=0.05`, `exponent=1`. These coefficients are recorded assumptions, not a live fee quote.

`src/engine.ts` has no fixture, team or venue-market identifiers. A fixture binds three explicitly reviewed instruments to a vector of payouts per contract in each modeled state. Known provider texts have pinned SHA-256 hashes. This is a curated policy, **not a universal natural-language rule parser**. Links expose the provider record and exact sentence. Regulation results and pre-kickoff cancellation are supported; post-kickoff abandonment without adjudication is not. No acceptable data at 24 hours uses the explicit per-market fallback, including equal split on the two-way total.

Decimal math throughout: `P&L = original shares × original payout − original cost − original fees + filled hedge shares × hedge payout − hedge principal − hedge fees`. YES ask = `1 − NO bid` using Jupiter's full-precision `no_dollars`, not its rounded cents ladder. Model applies a $5 minimum to fillable principal. Builder fee = 2% of fill value; platform fee per level = `quantity × 0.05 × p × (1−p)`. Round only for display. JupUSD funding; no estimated network fees, swaps, rebates, or original fees charged twice. An unfilled remainder carries neither cost nor settlement payout.

## Sources

- [Public wallet positions](https://api.jup.ag/prediction/v1/positions?ownerPubkey=4c2drmqWqT5uva3UDPJ5gUR2AvyKfkFVVr1j7jwbBJgg) · [Napoli fixture](https://jup.ag/prediction/POLY-1475124) · [Villa–PSG fixture](https://jup.ag/prediction/POLY-1475120).
- Napoli provider terms: [Napoli win](https://gamma-api.polymarket.com/markets/7431450), [Under](https://gamma-api.polymarket.com/markets/7432101), [exact 0–0](https://gamma-api.polymarket.com/markets/7433685). Paris: [PSG win](https://gamma-api.polymarket.com/markets/7431440), [Under](https://gamma-api.polymarket.com/markets/7432314), [exact 0–0](https://gamma-api.polymarket.com/markets/7433556).
- [Jupiter order-book format](https://developers.jup.ag/docs/prediction/events-and-markets), [builder fees](https://docs.jup.ag/user-docs/trade/predict/fees), [provider fee formula](https://docs.polymarket.com/trading/fees). Club badges bundled from Polymarket image URLs returned by Jupiter's team metadata.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:ui
# Or use an installed Chrome: CHROME_CHANNEL=chrome npm run test:ui
```

Browser tests serve the production build on port 4182. They cover the offline judge flow, both fixtures, depth and unfilled shares, changed terms blocking live results, and mobile editing. The numerical regression tests check against the independently documented Napoli research values.

## Source history

Clausebook was built and deployed during the hackathon before this directory was initialized as a Git repository. The commits and topic branches organize that work for review at publication time. Start at `main` for the complete, runnable submission. See the [source map](docs/source-map.md) for the calculation, wallet, evidence and test entry points.
