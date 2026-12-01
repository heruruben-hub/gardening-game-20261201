# Kebun Mentari — Sun Garden

An original gardening game for the make.fun bounty **"Make the best gardening game"**
(`best-gardening-game-20261201-2200`). Play it offline in a desktop browser:
serve `game/` with any static server (or `node serve.ts`) and open
`http://localhost:8080`.

## How to play

You run a small garden for one year: **28 days across four seasons**
(Semi, Panas, Panen, Hujan). Four beds hold 16 plots.

- **Plant** — pick a seed in the seed shop (keys 1–6) and click an empty
  plot. Six crops, each with its own schedule: Wortel (2 days), Tomat
  (3), Cabai (3), Stroberi (4, regrows once), Bunga Matahari (4) and Labu
  (5). A crop grows twice as fast in its favourite season.
- **Water** — pick up the watering can (C) and click a plot. Crops only
  grow overnight on damp soil; rain waters everything for free. Refill
  the can at the well (R).
- **Harvest** — click ripe crops with the basket (V). Harvests go to the
  basket on the right; sell them with **Jual Panen**.
- **Festival** — day 14 is the Harvest Festival: everything sells for
  double. Plan for it.
- **Pests** — snails sometimes appear overnight and stop a plot growing
  until you click them away.
- **End the day** — Space or the "Akhiri Hari" button. After day 28 the
  year ends and you get a grade (S/A/B/C/D) from your earnings.

Mouse and keyboard only; sounds are synthesised in code (M to mute).
No network requests, no assets — every plant is drawn in code.

## Screenshots

`shots.json` lists the four staged shots, all real renders of the game:

1. `1-title.jpg` — title screen over a fresh garden
2. `2-planting.jpg` — spring beds at every growth stage, watering can in hand
3. `3-festival.jpg` — festival day, ripe beds and a full harvest basket
4. `4-autumn-rain.jpg` — rainy autumn, pumpkins everywhere

## Files

- `game/index.html` + `game/src/*.js` — the game (config, world, render,
  input, sound, shots)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play
- `shots.json` — the screenshot scenes

## License

MIT — see `LICENSE`.
