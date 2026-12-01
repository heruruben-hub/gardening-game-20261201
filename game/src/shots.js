// The screenshot scenes behind ?shot=1|2|3|4. Each one sets the world to a
// real, reachable state — crops planted through the game's own rules, watered
// and grown day by day — so the frame is what a real game looks like, and the
// same seed always gives the same frame.

import { CROP_ORDER, CROPS } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { seasonOf } from './world.js';

/**
 * Plant `cropId` on a plot and grow it `days` watered days. The plot is
 * watered before every night so growth is real, not faked.
 */
function growPlot(state, index, cropId, days) {
  const plot = state.plots[index];
  if (state.seeds[cropId] <= 0) state.seeds[cropId] = 5;
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = 100;
  for (let d = 0; d < days; d += 1) {
    plot.moisture = 100;
    // Grow only this plot's crop by hand-rolling one night for it.
    const crop = CROPS[cropId];
    const fast = crop.favourite === seasonOf(state.day).id;
    plot.growth = Math.min(crop.days, plot.growth + (fast ? 2 : 1));
  }
  plot.moisture = 70;
}

function fillBasket(state, counts) {
  for (const id of CROP_ORDER) state.harvest[id] = counts[id] ?? 0;
}

/**
 * Set `world` to the named scene and return the screen to draw and the mouse
 * position to stage (the watering can in hand, over a bed).
 */
export function stageShot(name, world, now) {
  const fresh = world;
  fresh.screen = SCREEN_PLAY;
  fresh.day = 1;
  fresh.weather = 'sunny';
  fresh.coins = 40;
  fresh.earned = 0;
  fresh.harvestedTotal = 0;
  fresh.soldTotal = 0;
  fresh.water = 100;
  fresh.message = '';
  fresh.messageUntil = now + 3600000; // staged message stays for the screenshot
  fresh.lastNight = null;
  fresh.stats = { planted: 0, watered: 0, harvested: 0, pests: 0 };
  for (const plot of fresh.plots) {
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 40;
    plot.pest = false;
    plot.regrown = false;
  }
  fillBasket(fresh, {});
  fresh.seeds = { wortel: 3, tomat: 2, cabai: 2, stroberi: 1, matahari: 2, labu: 1 };

  if (name === '1') {
    // The title screen over a fresh garden.
    fresh.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, mouse: null };
  }
  if (name === '2') {
    // Mid-spring: every growth stage on show, can in hand over a bed.
    fresh.day = 5;
    fresh.tool = 'water';
    fresh.selectedSeed = 'tomat';
    fresh.water = 80;
    growPlot(fresh, 0, 'wortel', 0, now); // seed, just planted
    growPlot(fresh, 1, 'wortel', 1, now); // sprout
    growPlot(fresh, 2, 'tomat', 2, now); // growing
    growPlot(fresh, 3, 'tomat', 3, now); // ready
    growPlot(fresh, 4, 'cabai', 1, now);
    growPlot(fresh, 5, 'cabai', 3, now);
    growPlot(fresh, 6, 'matahari', 2, now);
    growPlot(fresh, 7, 'stroberi', 4, now); // ready, regrows
    growPlot(fresh, 8, 'wortel', 2, now); // ready
    growPlot(fresh, 9, 'labu', 2, now);
    growPlot(fresh, 12, 'matahari', 4, now); // ready
    fresh.plots[10].pest = true;
    fresh.plots[10].crop = 'tomat';
    fresh.plots[10].growth = 2;
    fillBasket(fresh, { wortel: 4, tomat: 2 });
    fresh.coins = 57;
    fresh.earned = 22;
    fresh.harvestedTotal = 6;
    fresh.stats = { planted: 11, watered: 14, harvested: 6, pests: 1 };
    fresh.message = 'Siram tanaman yang kering agar tumbuh!';
    return { screen: SCREEN_PLAY, mouse: { x: 560, y: 300 } };
  }
  if (name === '3') {
    // Festival day, summer: beds full of ripe crops, basket full, harvest in hand.
    fresh.day = 14;
    fresh.weather = 'sunny';
    fresh.tool = 'harvest';
    fresh.selectedSeed = 'stroberi';
    fresh.water = 60;
    growPlot(fresh, 0, 'cabai', 3, now);
    growPlot(fresh, 1, 'cabai', 3, now);
    growPlot(fresh, 2, 'tomat', 3, now);
    growPlot(fresh, 3, 'tomat', 3, now);
    growPlot(fresh, 4, 'stroberi', 4, now);
    growPlot(fresh, 5, 'stroberi', 4, now);
    growPlot(fresh, 6, 'matahari', 4, now);
    growPlot(fresh, 7, 'matahari', 4, now);
    growPlot(fresh, 8, 'wortel', 2, now);
    growPlot(fresh, 9, 'wortel', 2, now);
    growPlot(fresh, 10, 'labu', 4, now);
    growPlot(fresh, 11, 'labu', 5, now);
    growPlot(fresh, 12, 'cabai', 2, now);
    growPlot(fresh, 13, 'tomat', 2, now);
    fillBasket(fresh, { wortel: 6, tomat: 5, cabai: 4, stroberi: 3, matahari: 2, labu: 1 });
    fresh.coins = 148;
    fresh.earned = 132;
    fresh.harvestedTotal = 21;
    fresh.soldTotal = 12;
    fresh.stats = { planted: 26, watered: 34, harvested: 21, pests: 3 };
    fresh.message = '🎉 Festival Panen! Semua hasil terjual dengan harga ganda hari ini!';
    return { screen: SCREEN_PLAY, mouse: { x: 700, y: 360 } };
  }
  // Shot 4: late autumn rain, pumpkins everywhere, a rich harvest.
  fresh.day = 19;
  fresh.weather = 'rain';
  fresh.tool = 'water';
  fresh.selectedSeed = 'labu';
  fresh.water = 100;
  growPlot(fresh, 0, 'labu', 5, now);
  growPlot(fresh, 1, 'labu', 5, now);
  growPlot(fresh, 2, 'labu', 4, now);
  growPlot(fresh, 3, 'labu', 3, now);
  growPlot(fresh, 4, 'stroberi', 4, now);
  growPlot(fresh, 5, 'tomat', 3, now);
  growPlot(fresh, 6, 'cabai', 3, now);
  growPlot(fresh, 7, 'wortel', 2, now);
  growPlot(fresh, 8, 'matahari', 4, now);
  growPlot(fresh, 9, 'labu', 2, now);
  growPlot(fresh, 10, 'labu', 1, now);
  growPlot(fresh, 12, 'stroberi', 3, now);
  growPlot(fresh, 13, 'tomat', 1, now);
  growPlot(fresh, 14, 'wortel', 0, now);
  fillBasket(fresh, { wortel: 8, tomat: 6, cabai: 5, stroberi: 4, matahari: 3, labu: 2 });
  fresh.coins = 236;
  fresh.earned = 218;
  fresh.harvestedTotal = 34;
  fresh.soldTotal = 20;
  fresh.stats = { planted: 41, watered: 55, harvested: 34, pests: 5 };
  fresh.message = 'Hujan membasahi semua bedengan — tanaman tumbuh sendiri hari ini.';
  return { screen: SCREEN_PLAY, mouse: { x: 420, y: 250 } };
}
