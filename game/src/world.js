// Kebun Mentari — the garden simulation: plots, crops, water, seasons,
// weather, pests, the shop and the market. No drawing here.

import {
  BEDS, CAN, CROPS, CROP_ORDER, DAYS_PER_SEASON, FESTIVAL_DAY, PEST_CHANCE,
  PLOTS_PER_BED, SEASONS, SOIL, START, TOTAL_DAYS, WEATHER,
} from './config.js';
import { makeRandom, pickWeighted } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Growth stage of a plot's crop: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ready. */
export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  if (plot.growth >= crop.days) return 4;
  return Math.min(3, Math.floor((plot.growth / crop.days) * 4));
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function isFestival(day) {
  return day === FESTIVAL_DAY;
}

export function sellPrice(cropId, day) {
  const price = CROPS[cropId].sell;
  return isFestival(day) ? price * 2 : price;
}

function freshPlot() {
  return { tilled: true, crop: null, growth: 0, moisture: 40, pest: false, regrown: false };
}

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const state = {
    screen: SCREEN_TITLE,
    day: 1,
    coins: START.coins,
    earned: 0,
    harvestedTotal: 0,
    soldTotal: 0,
    seeds: { ...START.seeds },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    water: START.water,
    tool: 'water',
    selectedSeed: 'wortel',
    weather: 'sunny',
    plots: Array.from({ length: BEDS * PLOTS_PER_BED }, freshPlot),
    message: '',
    messageUntil: 0,
    muted: false,
    best: 0,
    stats: { planted: 0, watered: 0, harvested: 0, pests: 0 },
    overReason: '',
    random,
    // Overnight report shown after each day ends.
    lastNight: null,
  };
  return state;
}

export function resetWorld(state, seed = 1) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function setMessage(state, text, now) {
  state.message = text;
  state.messageUntil = now + 2600;
}

/** What happens when the player clicks a plot with the current tool. Returns a sound key or ''. */
export function applyTool(state, plotIndex, now) {
  const plot = state.plots[plotIndex];
  if (!plot || state.screen !== SCREEN_PLAY) return '';
  if (plot.pest) {
    plot.pest = false;
    state.stats.pests += 1;
    setMessage(state, 'Siput diusir! Tanaman bisa tumbuh lagi.', now);
    return 'pest';
  }
  if (state.tool === 'hoe') {
    if (plot.crop) {
      plot.crop = null;
      plot.growth = 0;
      setMessage(state, 'Tanaman dicabut, bedengan siap ditanam lagi.', now);
      return 'hoe';
    }
    return '';
  }
  if (state.tool === 'water') {
    if (!plot.crop) {
      setMessage(state, 'Tidak ada tanaman di sini untuk disiram.', now);
      return '';
    }
    if (state.water < CAN.perWater) {
      setMessage(state, 'Kendi kosong! Klik sumur (atau tekan R) untuk mengisi.', now);
      return '';
    }
    if (plot.moisture >= 100) {
      setMessage(state, 'Tanah ini sudah basah kuyup.', now);
      return '';
    }
    state.water -= CAN.perWater;
    plot.moisture = Math.min(100, plot.moisture + SOIL.waterGain);
    state.stats.watered += 1;
    return 'water';
  }
  if (state.tool === 'harvest') {
    if (!plot.crop || growthStage(plot) < 4) {
      setMessage(state, 'Belum ada yang siap panen di sini.', now);
      return '';
    }
    return harvestPlot(state, plot, now);
  }
  // plant tool
  const seed = state.selectedSeed;
  if (plot.crop) {
    setMessage(state, 'Bedengan ini sudah ditanami.', now);
    return '';
  }
  if ((state.seeds[seed] ?? 0) <= 0) {
    setMessage(state, `Benih ${CROPS[seed].name} habis — beli di toko benih.`, now);
    return '';
  }
  state.seeds[seed] -= 1;
  plot.crop = seed;
  plot.growth = 0;
  plot.regrown = false;
  state.stats.planted += 1;
  setMessage(state, `${CROPS[seed].name} ditanam. Siram agar tumbuh!`, now);
  return 'plant';
}

function harvestPlot(state, plot, now) {
  const crop = CROPS[plot.crop];
  state.harvest[plot.crop] += 1;
  state.harvestedTotal += 1;
  state.stats.harvested += 1;
  if (crop.regrow > 0 && !plot.regrown) {
    plot.regrown = true;
    plot.growth = Math.max(0, crop.days - crop.regrow);
    setMessage(state, `${crop.name} dipanen! Tanaman ini akan tumbuh lagi.`, now);
  } else {
    plot.crop = null;
    plot.growth = 0;
    setMessage(state, `${crop.name} dipanen! Jual di pasar untuk koin.`, now);
  }
  return 'harvest';
}

/** Buy one seed of `cropId` from the seed shop. */
export function buySeed(state, cropId, now) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seed) {
    setMessage(state, `Koin kurang untuk benih ${crop.name} (${crop.seed} koin).`, now);
    return '';
  }
  state.coins -= crop.seed;
  state.seeds[cropId] += 1;
  setMessage(state, `Benih ${crop.name} dibeli (${crop.seed} koin).`, now);
  return 'buy';
}

/** Sell everything in the harvest basket at today's prices. */
export function sellHarvest(state, now) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = state.harvest[id];
    if (n > 0) {
      total += n * sellPrice(id, state.day);
      count += n;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) {
    setMessage(state, 'Keranjang panen masih kosong.', now);
    return '';
  }
  state.coins += total;
  state.earned += total;
  state.soldTotal += count;
  setMessage(
    state,
    isFestival(state.day)
      ? `Festival Panen! ${count} hasil terjual ${total} koin (harga ganda)!`
      : `${count} hasil terjual ${total} koin.`,
    now,
  );
  return 'sell';
}

/** Refill the watering can at the well. */
export function refillCan(state, now) {
  if (state.water >= CAN.capacity) {
    setMessage(state, 'Kendi sudah penuh.', now);
    return '';
  }
  state.water = CAN.capacity;
  setMessage(state, 'Kendi diisi penuh dari sumur.', now);
  return 'refill';
}

/** Roll tonight's weather from the seeded random. */
function rollWeather(state) {
  return pickWeighted(state.random, WEATHER);
}

/**
 * End the day: crops grow on watered soil, rain soaks the beds, a pest may
 * arrive, then morning comes with new weather. Returns the overnight report.
 */
export function endDay(state, now) {
  const report = { grew: 0, ready: 0, withered: 0, pest: false, rain: false };
  const season = seasonOf(state.day);
  const raining = state.weather === 'rain';
  for (const plot of state.plots) {
    if (raining) plot.moisture = Math.min(100, plot.moisture + CAN.perRain);
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - SOIL.nightlyLoss);
      continue;
    }
    const watered = plot.moisture > 0 || raining;
    if (watered && !plot.pest) {
      const fast = CROPS[plot.crop].favourite === season.id;
      const before = growthStage(plot);
      plot.growth += fast ? 2 : 1;
      report.grew += 1;
      if (before < 4 && growthStage(plot) >= 4) report.ready += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - SOIL.nightlyLoss);
  }
  if (state.random() < PEST_CHANCE) {
    const grown = state.plots.map((p, i) => (p.crop && !p.pest ? i : -1)).filter((i) => i >= 0);
    if (grown.length > 0) {
      const target = grown[Math.floor(state.random() * grown.length)];
      state.plots[target].pest = true;
      report.pest = true;
    }
  }
  report.rain = raining;
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.screen = SCREEN_OVER;
    state.overReason = 'Satu tahun musim selesai!';
    state.lastNight = report;
    return report;
  }
  state.weather = rollWeather(state);
  state.lastNight = report;
  const bits = [];
  if (report.grew > 0) bits.push(`${report.grew} tanaman tumbuh`);
  if (report.ready > 0) bits.push(`${report.ready} siap panen`);
  if (report.pest) bits.push('siput muncul di bedengan!');
  if (report.rain) bits.push('hujan semalam membasahi tanah');
  setMessage(state, bits.length > 0 ? `Pagi hari ${state.day}: ${bits.join(', ')}.` : `Pagi hari ${state.day}.`, now);
  return report;
}

/** Final grade from the year's earnings. */
export function grade(state) {
  const score = state.coins + state.earned;
  if (score >= 400) return { letter: 'S', text: 'Tukang Kebun Legendaris!' };
  if (score >= 300) return { letter: 'A', text: 'Tukang Kebun Hebat!' };
  if (score >= 200) return { letter: 'B', text: 'Kebun yang Subur!' };
  if (score >= 120) return { letter: 'C', text: 'Kebun yang Lumayan!' };
  return { letter: 'D', text: 'Musim depan pasti lebih baik!' };
}
