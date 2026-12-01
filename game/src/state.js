// Harvest Hollow — game state, rules and the day cycle.
// Pure logic: no drawing, no DOM. A seeded RNG keeps staged shots
// and playtests reproducible; live play seeds it from the clock.
'use strict';

// Small deterministic RNG (mulberry32) so a ?seed= replays the same mornings.
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEASON_DAYS = 10;
const GOAL_COINS = 450;
const BED_COUNT = 12;
const CAN_MAX = 10;

const WEATHERS = ['sunny', 'cloudy', 'rainy'];

// Starting seed pouch: enough to fill half the beds on day 1.
const START_SEEDS = { radish: 2, lettuce: 2, carrot: 1, sunflower: 1, tomato: 0, pumpkin: 0 };

function emptyBed() {
  return { crop: null, progress: 0, wet: false, aphid: 0, wilted: false, bee: false, composted: false };
}

function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: 30,
    earned: 0,          // coins earned from harvests this season (the goal)
    spent: 0,
    harvestedCount: 0,
    compost: 0,
    can: CAN_MAX,
    seeds: Object.assign({}, START_SEEDS),
    basket: {},         // crop id -> count harvested (shown in the basket panel)
    beds: [],
    weather: 'sunny',
    demand: 'radish',
    tool: 'can',        // 'can' | 'shovel' | 'compost' | 'seed:<id>'
    selectedSeed: 'radish',
    phase: 'start',     // 'start' | 'play' | 'summary' | 'end'
    won: false,
    log: [],            // short event feed, newest last
    summary: null,      // last END DAY report
    stats: { planted: 0, watered: 0, harvested: 0, aphidsShooed: 0, wilted: 0, bees: 0, rainDays: 0 },
    rainFx: 0,          // rain particle timer for the renderer
  };
  for (let i = 0; i < BED_COUNT; i++) state.beds.push(emptyBed());
  rollMorning(state, true);
  return state;
}

function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 5) state.log.shift();
}

// Roll the morning's weather, market demand, aphids and the bee visit.
function rollMorning(state, firstDay) {
  const r = state.rng;
  // Weather: ~25% rain, ~25% cloudy, else golden sun.
  const w = r();
  state.weather = w < 0.25 ? 'rainy' : w < 0.5 ? 'cloudy' : 'sunny';
  if (state.weather === 'rainy') {
    state.stats.rainDays++;
    for (const b of state.beds) b.wet = true;
    state.rainFx = 1;
    log(state, 'Rain fell overnight — every bed is soaked, free!');
  }
  // Market demand: one crop pays double today.
  state.demand = CROPS[Math.floor(r() * CROPS.length)].id;
  log(state, 'Market wants ' + CROP_BY_ID[state.demand].name + ' today — double pay!');
  if (firstDay) return;
  // Aphids: 0-2 land on beds that hold a living crop.
  const hosts = state.beds.map((b, i) => ({ b, i })).filter((x) => x.b.crop && !x.b.wilted && !x.b.aphid);
  const n = Math.floor(r() * 3);
  for (let k = 0; k < n && hosts.length; k++) {
    const pick = hosts.splice(Math.floor(r() * hosts.length), 1)[0];
    pick.b.aphid = 1;
    log(state, 'Aphids landed on bed ' + (pick.i + 1) + ' — shoo them!');
  }
  // Bees: one growing sunflower gets a visit worth +6c honey at harvest.
  const suns = state.beds.map((b, i) => ({ b, i })).filter((x) => x.b.crop === 'sunflower' && !x.b.wilted && !cropReady(CROP_BY_ID.sunflower, x.b.progress));
  if (suns.length) {
    const pick = suns[Math.floor(r() * suns.length)];
    pick.b.bee = true;
    state.stats.bees++;
    log(state, 'A bee visited the sunflower on bed ' + (pick.i + 1) + ' — honey bonus!');
  }
}

// --- Player actions (all return true when they did something) ---

function selectSeed(state, id) {
  if (!CROP_BY_ID[id]) return false;
  state.selectedSeed = id;
  state.tool = 'seed:' + id;
  return true;
}

function plantBed(state, i) {
  const b = state.beds[i];
  if (!b || b.crop || b.wilted) return false;
  const id = state.selectedSeed;
  const crop = CROP_BY_ID[id];
  // A seed is paid for when bought; planting only spends it from the pouch.
  if ((state.seeds[id] || 0) < 1) return false;
  state.seeds[id]--;
  b.crop = id;
  b.progress = 0;
  b.aphid = 0;
  b.bee = false;
  state.stats.planted++;
  return true;
}

function waterBed(state, i) {
  const b = state.beds[i];
  if (!b || b.wet || state.can < 1) return false;
  b.wet = true;
  state.can--;
  state.stats.watered++;
  return true;
}

function refillCan(state) {
  if (state.can >= CAN_MAX) return false;
  state.can = CAN_MAX;
  return true;
}

function shooAphid(state, i) {
  const b = state.beds[i];
  if (!b || !b.aphid || b.wilted) return false;
  b.aphid = 0;
  state.stats.aphidsShooed++;
  return true;
}

function clearWilted(state, i) {
  const b = state.beds[i];
  if (!b || !b.wilted) return false;
  state.beds[i] = emptyBed();
  state.compost++;
  state.stats.wilted++;
  log(state, 'Cleared a wilted plant — +1 compost.');
  return true;
}

function applyCompost(state, i) {
  const b = state.beds[i];
  if (!b || !b.crop || b.wilted || state.compost < 1 || b.composted) return false;
  const crop = CROP_BY_ID[b.crop];
  if (cropReady(crop, b.progress)) return false;
  state.compost--;
  b.progress = Math.min(crop.days, b.progress + 1);
  b.composted = true;
  return true;
}

function harvestBed(state, i) {
  const b = state.beds[i];
  if (!b || !b.crop || b.wilted) return false;
  const crop = CROP_BY_ID[b.crop];
  if (!cropReady(crop, b.progress)) return false;
  const value = cropValue(crop, b, state.demand);
  state.coins += value;
  state.earned += value;
  state.harvestedCount++;
  state.stats.harvested++;
  state.basket[b.crop] = (state.basket[b.crop] || 0) + 1;
  state.beds[i] = emptyBed();
  // The freed bed keeps its water for the next seed.
  state.beds[i].wet = b.wet;
  return value;
}

function buySeed(state, id, n) {
  const crop = CROP_BY_ID[id];
  if (!crop) return false;
  const cost = crop.seed * n;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.spent += cost;
  state.seeds[id] = (state.seeds[id] || 0) + n;
  return true;
}

// --- The day cycle ---

// Grow what the day earned: a wet, living, aphid-free bed gains +1.
// An aphid left two mornings in a row wilts the crop.
function endDay(state) {
  const report = { harvested: 0, earned: 0, wilted: 0, grew: 0, rained: state.weather === 'rainy' };
  for (const b of state.beds) {
    if (!b.crop) { b.composted = false; continue; }
    if (b.wilted) { b.composted = false; continue; }
    if (b.aphid) {
      b.aphid++;
      if (b.aphid >= 3) {
        b.wilted = true;
        b.aphid = 0;
        report.wilted++;
        log(state, 'A crop wilted under the aphids!');
      }
      b.composted = false;
      continue;
    }
    if (b.wet) {
      const crop = CROP_BY_ID[b.crop];
      if (!cropReady(crop, b.progress)) {
        b.progress++;
        b.wet = false;
        report.grew++;
      }
    }
    b.composted = false;
  }
  state.summary = report;
  state.day++;
  if (state.day > SEASON_DAYS) {
    state.phase = 'end';
    state.won = state.earned >= GOAL_COINS;
    log(state, state.won ? 'Season complete — goal reached!' : 'Season over — so close.');
    return report;
  }
  state.phase = 'summary';
  rollMorning(state, false);
  return report;
}

function continueFromSummary(state) {
  if (state.phase === 'summary') state.phase = 'play';
}

function restart(state) {
  const fresh = newGame((state.seed + 7919) >>> 0);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh);
}

if (typeof module !== 'undefined') module.exports = {
  makeRng, newGame, rollMorning, selectSeed, plantBed, waterBed, refillCan,
  shooAphid, clearWilted, applyCompost, harvestBed, buySeed, endDay,
  continueFromSummary, restart, SEASON_DAYS, GOAL_COINS, BED_COUNT, CAN_MAX,
  START_SEEDS, emptyBed, log,
};
