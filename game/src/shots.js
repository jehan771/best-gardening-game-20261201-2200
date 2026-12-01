// Harvest Hollow — staged screenshots and the playtest handle.
// ?shot=start|play|rain|end&seed=N builds a deterministic scene from the
// game's own code (no mocks, no edits to the render path), then sets
// window.__shotReady so a screenshot runner knows the frame is done.
// window.__game exposes the live state and actions for headless playtests.
'use strict';

function parseQuery() {
  const q = {};
  const s = window.location.search.replace(/^\?/, '');
  for (const part of s.split('&')) {
    if (!part) continue;
    const kv = part.split('=');
    q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
  }
  return q;
}

// Plant a fixed, photogenic garden: every crop at a different stage,
// one ready to harvest, one aphid, one bee, one wet bed, one wilted.
function stagePlayGarden(state) {
  const plan = [
    { crop: 'radish', progress: 2 },    // ready
    { crop: 'lettuce', progress: 1 },
    { crop: 'carrot', progress: 2 },
    { crop: 'sunflower', progress: 2, bee: true },
    { crop: 'tomato', progress: 3 },
    { crop: 'pumpkin', progress: 2 },
    { crop: 'radish', progress: 1 },
    { crop: 'lettuce', progress: 2 },   // ready
    { crop: 'carrot', progress: 1 },
    { crop: 'sunflower', progress: 1 },
    { crop: 'tomato', progress: 1 },
    { crop: 'pumpkin', progress: 4 },
  ];
  state.beds = plan.map((p) => {
    const b = emptyBed();
    b.crop = p.crop;
    b.progress = p.progress;
    b.bee = !!p.bee;
    return b;
  });
  state.beds[1].wet = true;
  state.beds[4].wet = true;
  state.beds[6].wet = true;
  state.beds[2].aphid = 1;
  state.beds[10].wilted = true;
  state.beds[10].crop = 'carrot';
  state.beds[10].progress = 2;
  state.coins = 87;
  state.earned = 142;
  state.compost = 2;
  state.can = 7;
  state.day = 4;
  state.weather = 'sunny';
  state.demand = 'tomato';
  state.tool = 'can';
  state.selectedSeed = 'tomato';
  state.seeds = { radish: 3, lettuce: 2, carrot: 2, sunflower: 1, tomato: 2, pumpkin: 1 };
  state.basket = { radish: 4, lettuce: 3, carrot: 2 };
  state.harvestedCount = 9;
  state.phase = 'play';
  state.log = [
    'Market wants Tomato today — double pay!',
    'A bee visited the sunflower on bed 4 — honey bonus!',
    'Aphids landed on bed 3 — shoo them!',
  ];
}

function stageRainGarden(state) {
  stagePlayGarden(state);
  state.weather = 'rainy';
  state.day = 6;
  for (const b of state.beds) b.wet = true;
  state.rainFx = 1;
  state.log = [
    'Rain fell overnight — every bed is soaked, free!',
    'Market wants Pumpkin today — double pay!',
  ];
  state.demand = 'pumpkin';
}

function stageEndGarden(state) {
  stagePlayGarden(state);
  state.day = 11;
  state.phase = 'end';
  state.earned = 512;
  state.coins = 96;
  state.spent = 74;
  state.harvestedCount = 29;
  state.won = true;
  state.stats = { planted: 34, watered: 58, harvested: 29, aphidsShooed: 7, wilted: 2, bees: 5, rainDays: 3 };
}

// Build the staged scene for ?shot=... Returns the state to play.
function applyShot(state, shot) {
  if (!shot) return state;
  if (shot === 'start') {
    state.phase = 'start';
    state.day = 1;
    state.weather = 'sunny';
    state.demand = 'radish';
    return state;
  }
  if (shot === 'play') { stagePlayGarden(state); return state; }
  if (shot === 'rain') { stageRainGarden(state); return state; }
  if (shot === 'end') { stageEndGarden(state); return state; }
  return state;
}

// The handle headless playtests drive: real clicks, keys and state reads.
function exposeGame(state, hooks) {
  window.__game = {
    state,
    click(x, y) { return hooks.click(x, y); },
    key(k) { return hooks.key(k); },
    bedRect(i) { return bedRect(i); },
    hitTest(x, y) { return hitTest(state, x, y); },
    buy(id) { return buySeedAction(state, id); },
    plant(i) { state.tool = 'seed:' + state.selectedSeed; return applyBedAction(state, i); },
    water(i) { state.tool = 'can'; return applyBedAction(state, i); },
    harvest(i) { return harvestBed(state, i); },
    endDay() { return endDay(state); },
    summary() { return continueFromSummary(state); },
    reset() { restart(state); },
  };
  window.__shotReady = false;
}

if (typeof module !== 'undefined') module.exports = { parseQuery, applyShot, exposeGame, stagePlayGarden, stageRainGarden, stageEndGarden };
