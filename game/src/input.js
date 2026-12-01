// Kebun Mentari — keyboard and mouse input, translated into game actions.
// Hit geometry lives in render.js; this file only decides what a press means.

import { CROPS, CROP_ORDER } from './config.js';
import { hitTest } from './render.js';
import {
  applyTool, buySeed, endDay, refillCan, sellHarvest,
} from './world.js';

/**
 * Handle a key press. Returns a sound key ('' for none). `hooks` carries the
 * actions only the shell can do: start, restart, toggleMute, and endDay's
 * day-change jingle is returned as 'day'.
 */
export function handleKey(state, key, now, hooks) {
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    hooks.start();
    return 'click';
  }
  if (state.screen === 'over' && (k === 'enter' || k === ' ' || k === 'r')) {
    hooks.restart();
    return 'click';
  }
  if (state.screen !== 'play') return '';
  if (k === 'm') {
    hooks.toggleMute();
    return 'click';
  }
  if (k === ' ') {
    endDay(state, now);
    return 'day';
  }
  if (k === 'r') return refillCan(state, now);
  if (k === 'c') { state.tool = 'water'; return 'click'; }
  if (k === 'v') { state.tool = 'harvest'; return 'click'; }
  if (k === 'b') { state.tool = 'hoe'; return 'click'; }
  const seedIndex = CROP_ORDER.findIndex((id) => CROPS[id].key === k);
  if (seedIndex >= 0) {
    state.tool = 'plant';
    state.selectedSeed = CROP_ORDER[seedIndex];
    return 'click';
  }
  return '';
}

/** Handle a click at logical coordinates (x, y). Returns a sound key. */
export function handleClick(state, x, y, now, hooks) {
  const hit = hitTest(state, x, y);
  if (!hit) return '';
  if (hit.kind === 'start') {
    hooks.start();
    return 'click';
  }
  if (hit.kind === 'restart') {
    hooks.restart();
    return 'click';
  }
  if (hit.kind === 'plot') return applyTool(state, hit.index, now);
  if (hit.kind === 'seed') {
    const bought = buySeed(state, hit.id, now);
    if (bought) {
      state.tool = 'plant';
      state.selectedSeed = hit.id;
    }
    return bought;
  }
  if (hit.kind === 'tool') {
    state.tool = hit.id;
    return 'click';
  }
  if (hit.kind === 'sell') return sellHarvest(state, now);
  if (hit.kind === 'endday') {
    endDay(state, now);
    return 'day';
  }
  if (hit.kind === 'well') return refillCan(state, now);
  if (hit.kind === 'mute') {
    hooks.toggleMute();
    return 'click';
  }
  return '';
}
