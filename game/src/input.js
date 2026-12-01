// Harvest Hollow — mouse and keyboard input.
// Hit-tests the layout rects from render.js and turns clicks into
// state actions; every action plays its sound and reports what happened.
'use strict';

// What is under the pointer: {kind, index} or null.
// kinds: 'seed', 'bed', 'pond', 'tool', 'endday', 'start', 'summary', 'again'.
function hitTest(state, x, y) {
  if (state.phase === 'start') {
    if (x >= 470 && x <= 810 && y >= 470 && y <= 526) return { kind: 'start', index: 0 };
    return null;
  }
  if (state.phase === 'summary') {
    if (x >= 500 && x <= 780 && y >= 424 && y <= 472) return { kind: 'summary', index: 0 };
    return null;
  }
  if (state.phase === 'end') {
    if (x >= 470 && x <= 810 && y >= 520 && y <= 572) return { kind: 'again', index: 0 };
    return null;
  }
  // Seed shop rows (buy "+" button first, then the row itself).
  const p = Layout.leftPanel;
  const seedTop = p.y + 62;
  if (x >= p.x + 10 && x <= p.x + p.w - 10) {
    for (let i = 0; i < CROPS.length; i++) {
      const ry = seedTop + i * 52;
      if (y >= ry && y <= ry + 46) {
        const bx = p.x + 10 + (p.w - 20) - 20;
        if (Math.hypot(x - bx, y - (ry + 23)) <= 15) return { kind: 'buy', index: i };
        return { kind: 'seed', index: i };
      }
    }
  }
  // Beds.
  for (let i = 0; i < state.beds.length; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'bed', index: i };
  }
  // Right panel: pond, tools, END DAY.
  const rp = Layout.rightPanel;
  const pondY = rp.y + 14 + 70 + 96;
  if (x >= rp.x + 12 && x <= rp.x + rp.w - 12 && y >= pondY && y <= pondY + 74) return { kind: 'pond', index: 0 };
  const toolY = pondY + 86 + 20;
  let tx = rp.x + 12;
  const toolIds = ['can', 'shovel', 'compost'];
  for (let i = 0; i < toolIds.length; i++) {
    if (x >= tx && x <= tx + 82 && y >= toolY && y <= toolY + 40) return { kind: 'tool', index: toolIds[i] };
    tx += 88;
  }
  const endY = toolY + 52;
  if (x >= rp.x + 12 && x <= rp.x + rp.w - 12 && y >= endY && y <= endY + 52) return { kind: 'endday', index: 0 };
  return null;
}

// Apply one click. Returns a short message for the footer/log, or ''.
function handleClick(state, x, y) {
  const hit = hitTest(state, x, y);
  if (!hit) return '';
  if (hit.kind === 'start') {
    state.phase = 'play';
    AudioFX.day();
    log(state, 'Day 1 — plant your first seeds!');
    return 'Season started';
  }
  if (hit.kind === 'summary') {
    continueFromSummary(state);
    AudioFX.day();
    return 'Day ' + state.day + ' begins';
  }
  if (hit.kind === 'again') {
    restart(state);
    state.phase = 'start';
    return 'New season ready';
  }
  if (hit.kind === 'seed') {
    const crop = CROPS[hit.index];
    selectSeed(state, crop.id);
    AudioFX.click();
    return crop.name + ' selected';
  }
  if (hit.kind === 'buy') {
    return buySeedAction(state, CROPS[hit.index].id);
  }
  if (hit.kind === 'pond') {
    if (refillCan(state)) { AudioFX.water(); return 'Can refilled at the pond'; }
    AudioFX.error();
    return 'Can is already full';
  }
  if (hit.kind === 'tool') {
    state.tool = hit.index;
    AudioFX.click();
    return hit.index === 'can' ? 'Watering can in hand'
      : hit.index === 'shovel' ? 'Shovel in hand'
      : 'Compost in hand';
  }
  if (hit.kind === 'endday') {
    endDay(state);
    if (state.phase === 'end') AudioFX.win();
    else AudioFX.day();
    return 'Day ended';
  }
  if (hit.kind === 'bed') {
    return applyBedAction(state, hit.index);
  }
  return '';
}

// The tool in hand decides what a bed click does.
function applyBedAction(state, i) {
  const b = state.beds[i];
  if (!b) return '';
  // Ready crops harvest on click, whatever the tool (except shovel on wilted).
  if (b.crop && !b.wilted && cropReady(CROP_BY_ID[b.crop], b.progress)) {
    const v = harvestBed(state, i);
    if (v) { AudioFX.harvest(); AudioFX.coin(); return 'Harvested +' + v + 'c'; }
  }
  if (b.wilted) {
    // Any click clears a wilted plant — the shovel's reward is compost.
    if (clearWilted(state, i)) { AudioFX.shoo(); return 'Wilted plant cleared — +1 compost'; }
  }
  if (state.tool === 'can') {
    if (b.aphid) {
      if (shooAphid(state, i)) { AudioFX.shoo(); return 'Aphids shooed!'; }
    }
    if (!b.crop) { AudioFX.error(); return 'Plant a seed first'; }
    if (waterBed(state, i)) { AudioFX.water(); return 'Watered bed ' + (i + 1); }
    if (state.can < 1) { AudioFX.error(); return 'Can is empty — refill at the pond [R]'; }
    AudioFX.error();
    return 'That bed is already wet';
  }
  if (state.tool === 'shovel') {
    if (b.crop && !b.wilted) { AudioFX.error(); return 'Shovel is for wilted plants'; }
    if (!b.crop) { AudioFX.error(); return 'Nothing to dig here'; }
  }
  if (state.tool === 'compost') {
    if (applyCompost(state, i)) { AudioFX.plant(); return 'Compost fed the crop — +1 growth!'; }
    AudioFX.error();
    return 'Compost needs a growing crop (1x per bed per day)';
  }
  if (state.tool.startsWith('seed:')) {
    if (b.crop) { AudioFX.error(); return 'Bed already planted'; }
    if ((state.seeds[state.selectedSeed] || 0) < 1) { AudioFX.error(); return 'No ' + CROP_BY_ID[state.selectedSeed].name + ' seeds left — buy more'; }
    if (plantBed(state, i)) { AudioFX.plant(); return CROP_BY_ID[state.selectedSeed].name + ' planted in bed ' + (i + 1); }
    AudioFX.error();
    return 'Could not plant here';
  }
  return '';
}

// Keyboard shortcuts. Returns a message like handleClick.
function handleKey(state, key) {
  const k = key.toLowerCase();
  if (state.phase === 'start' && (k === 'enter' || k === ' ')) return handleClick(state, 640, 498);
  if (state.phase === 'summary' && (k === 'enter' || k === ' ' || k === 'e')) return handleClick(state, 640, 448);
  if (state.phase === 'end' && (k === 'enter' || k === ' ')) return handleClick(state, 640, 546);
  if (state.phase !== 'play') return '';
  if (k >= '1' && k <= '6') {
    selectSeed(state, CROPS[Number(k) - 1].id);
    AudioFX.click();
    return CROPS[Number(k) - 1].name + ' selected';
  }
  if (k === 'c') { state.tool = 'can'; AudioFX.click(); return 'Watering can in hand'; }
  if (k === 's') { state.tool = 'shovel'; AudioFX.click(); return 'Shovel in hand'; }
  if (k === 'k') { state.tool = 'compost'; AudioFX.click(); return 'Compost in hand'; }
  if (k === 'r') {
    if (refillCan(state)) { AudioFX.water(); return 'Can refilled at the pond'; }
    AudioFX.error(); return 'Can is already full';
  }
  if (k === 'e') {
    endDay(state);
    if (state.phase === 'end') AudioFX.win(); else AudioFX.day();
    return 'Day ended';
  }
  if (k === 'm') {
    const on = AudioFX.toggle();
    return on ? 'Sound on' : 'Sound muted';
  }
  if (k === 'h') {
    state.phase = 'start';
    return 'Help — start overlay';
  }
  return '';
}

// Buying seeds: click a seed row with the right mouse button, or the
// shop's buy shortcut — implemented as a direct call for the playtest.
function buySeedAction(state, id) {
  if (buySeed(state, id, 1)) { AudioFX.coin(); return 'Bought 1 ' + CROP_BY_ID[id].name + ' seed'; }
  AudioFX.error();
  return 'Not enough coins';
}

if (typeof module !== 'undefined') module.exports = { hitTest, handleClick, applyBedAction, handleKey, buySeedAction };
