// Harvest Hollow — bootstrap and game loop.
// Scales the 1280x720 canvas to the window, forwards mouse/keyboard to
// input.js, and renders every animation frame.
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const query = parseQuery();
  const seed = query.seed ? (parseInt(query.seed, 10) >>> 0) : ((Date.now() ^ 0x9e3779b9) >>> 0);
  let state = newGame(seed);
  applyShot(state, query.shot || '');

  let hover = null;
  let mouse = null;
  let lastMsg = '';
  let msgUntil = 0;

  function toGameCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (VIEW_W / rect.width),
      y: (ev.clientY - rect.top) * (VIEW_H / rect.height),
    };
  }

  function showMessage(msg) {
    lastMsg = msg;
    msgUntil = performance.now() + 2600;
  }

  const hooks = {
    click(x, y) {
      const m = handleClick(state, x, y);
      if (m) showMessage(m);
      return m;
    },
    key(k) {
      const m = handleKey(state, k);
      if (m) showMessage(m);
      return m;
    },
  };

  canvas.addEventListener('mousemove', (ev) => {
    const p = toGameCoords(ev);
    mouse = p;
    hover = hitTest(state, p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => { mouse = null; hover = null; });
  canvas.addEventListener('click', (ev) => {
    const p = toGameCoords(ev);
    hooks.click(p.x, p.y);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'F5') return;
    const m = hooks.key(ev.key);
    if (m) ev.preventDefault();
  });

  exposeGame(state, hooks);

  // Toast for the last action, drawn over the footer.
  function drawToast(now) {
    if (!lastMsg || now > msgUntil) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (msgUntil - now) / 400);
    const w = ctx.measureText(lastMsg).width + 36;
    ctx.fillStyle = 'rgba(43,32,18,0.92)';
    roundRect(ctx, 640 - w / 2, 606, w, 34, 17);
    ctx.fill();
    text(ctx, lastMsg, 640, 624, 15, '#ffe9b0', 'center', '700');
    ctx.restore();
  }

  let firstFrame = true;
  function frame(now) {
    render(ctx, state, hover, now, mouse);
    drawToast(now);
    if (firstFrame) {
      firstFrame = false;
      // The frame is fully drawn: screenshots may be taken now.
      window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
