// Harvest Hollow — crop catalogue.
// One crop = one row of the economy: seed price, days to grow, harvest pay.
// Short cycles pay fast and fund the slow, high-value crops.
'use strict';

const CROPS = [
  { id: 'radish',    name: 'Radish',    seed: 3,  days: 2, pay: 8,  leaf: '#7dc242', fruit: '#e14b5a', desc: 'Quick & cheap' },
  { id: 'lettuce',   name: 'Lettuce',   seed: 4,  days: 2, pay: 10, leaf: '#58b368', fruit: '#8fd694', desc: 'Fast leafy green' },
  { id: 'carrot',    name: 'Carrot',    seed: 5,  days: 3, pay: 14, leaf: '#4da34d', fruit: '#f28c28', desc: 'Sweet orange root' },
  { id: 'sunflower', name: 'Sunflower', seed: 6,  days: 3, pay: 18, leaf: '#4c9a3f', fruit: '#ffc93c', desc: 'Bees love it (+6c honey)' },
  { id: 'tomato',    name: 'Tomato',    seed: 8,  days: 4, pay: 24, leaf: '#3f8f3a', fruit: '#e23b2e', desc: 'Heavy red clusters' },
  { id: 'pumpkin',   name: 'Pumpkin',   seed: 12, days: 5, pay: 36, leaf: '#3e7d32', fruit: '#ef7d1a', desc: 'Slow, worth the wait' },
];

const CROP_BY_ID = {};
for (const c of CROPS) CROP_BY_ID[c.id] = c;

// Growth stage of a planted crop: 0 seed, 1 sprout, 2 growing, 3 ready.
function cropStage(crop, progress) {
  if (progress >= crop.days) return 3;
  if (progress <= 0) return 0;
  const f = progress / crop.days;
  if (f < 0.4) return 1;
  return 2;
}

function cropReady(crop, progress) {
  return progress >= crop.days;
}

// Harvest value of one ready crop in a bed: demand doubles it,
// a bee-visited sunflower pays +6c of honey on top.
function cropValue(crop, bed, demandId) {
  let v = crop.pay;
  if (demandId === crop.id) v *= 2;
  if (crop.id === 'sunflower' && bed && bed.bee) v += 6;
  return v;
}

if (typeof module !== 'undefined') module.exports = { CROPS, CROP_BY_ID, cropStage, cropReady, cropValue };
