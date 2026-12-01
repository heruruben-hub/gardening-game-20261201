// Kebun Mentari — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** A season year: 4 seasons of 7 days, 28 days in all. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'semi', name: 'Semi', color: '#7ec850', light: '#dff5c8', hint: 'Matahari tumbuh 2x cepat' },
  { id: 'panas', name: 'Panas', color: '#f2a541', light: '#ffe9c4', hint: 'Cabai tumbuh 2x cepat' },
  { id: 'panen', name: 'Panen', color: '#c97b2d', light: '#f6ddba', hint: 'Labu tumbuh 2x cepat' },
  { id: 'hujan', name: 'Hujan', color: '#5b8fd6', light: '#cfe2fa', hint: 'Hujan membasahi tanah' },
];
export const TOTAL_DAYS = 28;
/** Day 14 is the Harvest Festival: everything sells for double. */
export const FESTIVAL_DAY = 14;

export const WEATHER = {
  sunny: { name: 'Cerah', icon: '☀', chance: 0.6 },
  cloudy: { name: 'Berawan', icon: '☁', chance: 0.25 },
  rain: { name: 'Hujan', icon: '🌧', chance: 0.15 },
};

/**
 * The six crops. days: watered days to mature. seed: price of one seed.
 * sell: coins one harvest pays. favourite: the season it grows twice as fast in.
 * regrow: after harvest it grows back once, this many days later.
 */
export const CROPS = {
  wortel: { name: 'Wortel', days: 2, seed: 3, sell: 8, favourite: null, regrow: 0, leaf: '#3f9e4d', fruit: '#e8822e', key: '1' },
  tomat: { name: 'Tomat', days: 3, seed: 5, sell: 14, favourite: null, regrow: 0, leaf: '#2f7d3a', fruit: '#e23b2e', key: '2' },
  cabai: { name: 'Cabai', days: 3, seed: 6, sell: 16, favourite: 'panas', regrow: 0, leaf: '#2f7d3a', fruit: '#c81e1e', key: '3' },
  stroberi: { name: 'Stroberi', days: 4, seed: 8, sell: 22, favourite: null, regrow: 2, leaf: '#3f9e4d', fruit: '#ef2d5e', key: '4' },
  matahari: { name: 'Bunga Matahari', short: 'Matahari', days: 4, seed: 7, sell: 18, favourite: 'semi', regrow: 0, leaf: '#4a7d2e', fruit: '#f7c948', key: '5' },
  labu: { name: 'Labu', days: 5, seed: 10, sell: 30, favourite: 'panen', regrow: 0, leaf: '#2f7d3a', fruit: '#e8862e', key: '6' },
};
export const CROP_ORDER = ['wortel', 'tomat', 'cabai', 'stroberi', 'matahari', 'labu'];

export const START = {
  coins: 40,
  water: 100,
  seeds: { wortel: 3, tomat: 2, cabai: 2, stroberi: 1, matahari: 2, labu: 1 },
};

/** Water the can holds, and what one watering costs. */
export const CAN = { capacity: 100, perWater: 20, perRain: 50 };
/** Moisture a plot gains from one watering, and loses each night. */
export const SOIL = { waterGain: 60, nightlyLoss: 35 };
/** Chance a snail pest appears on a grown plot each night. */
export const PEST_CHANCE = 0.15;

/** The four beds, each a 2x2 patch of plots. */
export const BEDS = 4;
export const PLOTS_PER_BED = 4;

export const TOOLS = {
  plant: { name: 'Tanam', key: '1-6' },
  water: { name: 'Siram (Kendi)', key: 'C' },
  harvest: { name: 'Panen', key: 'V' },
  hoe: { name: 'Cangkul', key: 'B' },
};

export const PALETTE = {
  sky: '#bfe6f5',
  skyRain: '#9db8c9',
  grass: '#79b34a',
  grassDark: '#5f9c3c',
  soil: '#7a5230',
  soilWet: '#5d3d22',
  soilDry: '#8a6a44',
  bedWood: '#a4713f',
  panel: '#fff8e7',
  panelEdge: '#d9b380',
  text: '#3a2a18',
  muted: '#7a6a52',
  gold: '#f2b705',
  water: '#3fa7d6',
  button: '#4caf50',
  buttonEdge: '#2e7d32',
  danger: '#d64541',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'kebun-mentari.best';
