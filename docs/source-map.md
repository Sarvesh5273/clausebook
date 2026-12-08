# Reviewing Clausebook

Start on `main`. The topic branches are publication checkpoints containing the files indicated by their names. They are useful for reading individual parts of the submission; they are not separate applications.

| Question | Read |
|---|---|
| What is from a real wallet? | `src/data/sources.json`, `src/wallet.ts`, `public/evidence/second-wallet.json` |
| How can I reproduce the archived terms and position receipts? | `scripts/capture-sources.mjs` and the sources in `README.md`. Books are a separate immutable replay input. |
| How do book levels become hedge cost? | `src/data/books.json`, `src/engine.ts`, `public/evidence/route-fees.json` |
| Why are these contracts compared? | `src/fixtures.ts`: explicit, hash-pinned contracts, per-state payout vectors and original sentences |
| What stops stale terms being used with fresh books? | `src/live.ts` and the changed-clause case in `browser-tests/flow.spec.ts` |
| How does a judge operate the demo? | `index.html`, `src/main.ts` and the walkthrough in `README.md` |
| What happens with an unverified basis or NO position? | `tests/wallet.test.ts`, `browser-tests/wallet.spec.ts` |
| Where are the settlement regression checks? | `tests/settlement.test.ts`, `browser-tests/release.spec.ts`, `browser-tests/selection.spec.ts` |
| Where is the bounded 18-fixture study? | `scripts/audit-fixtures.mjs`, `public/evidence/fixture-audit.json` |
| Can the second-wallet check be repeated? | `scripts/proof-wallet.mjs` uses the browser against a running app while the position is open. The original result is archived in `public/evidence/second-wallet.json`. |
| Where is the diagram artwork generated? | `scripts/technical-boards.mjs`: `node --import tsx scripts/technical-boards.mjs` writes SVGs under `release/technical/`. The final films are linked in the README. |
