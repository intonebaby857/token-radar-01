[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01) [![rank](https://make.fun/badge/token-radar-01/intonebaby857/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01) [![reward](https://make.fun/badge/token-radar-01/intonebaby857/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01)

# Token Launch Radar

A program that reads a sealed DefiLlama snapshot (758 protocols, 2026-11-14),
ranks the protocols that record no token by what their launch would be worth,
and writes a static web dashboard for farming them.

## What it hands in

- `main.ts` — Node 22, standard library only. Reads the snapshot, writes
  `board.json`, `data.js` and `dossier.json`, and copies `dashboard/` and
  `screenshots/` into the output directory. Deterministic: two runs write
  identical bytes.
- `lib/model.ts` — the value model and the farm-plan generator.
- `vendor/makefun-board.ts` — the dossier library, copied as-is.
- `dashboard/` — the static page (no network): sortable and filterable board,
  a detail view with a farm plan for every protocol, and a separate live-token
  section for protocols whose token already trades.
- `board.json` — 200 rows: all 40 watchlist protocols plus 160 early
  pre-token protocols below the $50M floor, picked by TVL. Every row carries
  an implied value and a six-step farm plan.
- `screenshots/` — the board, a detail view, and a filtered view.

## The value model (radar-2)

```
implied = TVL x 0.30 x (1 + clamped 7-day change x 0.6) x maturity
maturity = 0.50 + min(age_days, 730) / 730 x 0.50   (365 days when the listing date is unknown)
growth clamped to -60% … +120%
```

The model uses only the snapshot's own figures — TVL, seven-day change, and
how long the protocol has run with no token recorded. No protocol name is
special-cased. A protocol is called pre-token only in the sense that the
snapshot records no token for it; that is the record, not proof that no
token exists. Implied value is this entry's own claim and does not predict
whether or when a token is issued.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json|directory>
```

Then open `out/dashboard/index.html` in a browser.
