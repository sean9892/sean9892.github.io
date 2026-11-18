import { createBoard, seedBoard, resizeBoard, parseBoard, shuffleBag, spawn, move, rotate, hardDrop, settle, pieceCells } from './board.mjs';

const canvas = document.getElementById('background');
if (canvas) {
  try { start(canvas); } catch { canvas.hidden = true; }
}

function start(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const layer = document.createElement('canvas');
  const base = layer.getContext('2d');
  if (!base) return;
  const key = 'archive.board.v1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const article = !!document.querySelector('article');
  const controls = document.getElementById('background-controls');
  const pauseButton = document.getElementById('background-pause');
  const playButton = document.getElementById('background-play');
  const help = document.getElementById('background-help');
  let paused = false;
  try { paused = localStorage.getItem('archive.motion.v1') === 'paused'; } catch {}
  const patterns = makePatterns();
  const held = new Map();
  let bag = [];
  let board, piece, width, height, cell, offsetY, density;
  let gravity, frame, repeat, active = false, controlOnly = false;

  function read() {
    try { return parseBoard(localStorage.getItem(key)); } catch { return null; }
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(board)); } catch {}
  }
  function next(type) {
    if (!type) {
      if (!bag.length) bag = shuffleBag();
      type = bag.pop();
    }
    piece = spawn(board, type);
    if (!piece) {
      board = createBoard(board.cols, board.rows);
      save();
      rebuild();
      piece = spawn(board, type);
    }
  }
  function drawCell(context, type, x, y) {
    context.drawImage(patterns[type], x * cell + 1, offsetY + y * cell + 1, cell - 2, cell - 2);
    context.strokeStyle = type === 'O' ? '#fff' : '#000';
    context.lineWidth = 1;
    context.strokeRect(x * cell + 1.5, offsetY + y * cell + 1.5, cell - 3, cell - 3);
  }
  function rebuild() {
    const style = getComputedStyle(document.documentElement);
    base.fillStyle = style.getPropertyValue('--bg').trim() || '#fff';
    base.fillRect(0, 0, width, height);
    base.strokeStyle = style.getPropertyValue('--grid').trim() || '#ddd';
    base.lineWidth = 1;
    base.beginPath();
    for (let x = 0; x <= board.cols; x++) {
      base.moveTo(x * cell + 0.5, 0);
      base.lineTo(x * cell + 0.5, height);
    }
    for (let y = 0; y <= board.rows; y++) {
      base.moveTo(0, offsetY + y * cell + 0.5);
      base.lineTo(width, offsetY + y * cell + 0.5);
    }
    base.stroke();
    board.cells.forEach((type, index) => {
      if (type) drawCell(base, type, index % board.cols, Math.floor(index / board.cols));
    });
  }
  function paint() {
    if (frame || document.hidden) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(layer, 0, 0, width, height);
      if (piece) for (const [x, y] of pieceCells(piece)) drawCell(ctx, piece.type, x, y);
    });
  }
  function resize(restoring = false) {
    stopInput();
    width = window.innerWidth;
    height = window.innerHeight;
    cell = Math.max(40, width / 128, height / 128);
    const cols = Math.max(4, Math.ceil(width / cell)), rows = Math.max(4, Math.ceil(height / cell));
    const previous = (restoring && read()) || board || read();
    const changed = !previous || previous.cols !== cols || previous.rows !== rows;
    board = previous ? resizeBoard(previous, cols, rows) : seedBoard(cols, rows);
    offsetY = height - rows * cell;
    // Bound both backing stores on large/high-density screens.
    density = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4000000 / (width * height)));
    for (const surface of [canvas, layer]) {
      surface.width = Math.ceil(width * density);
      surface.height = Math.ceil(height * density);
    }
    ctx.setTransform(density, 0, 0, density, 0, 0);
    base.setTransform(density, 0, 0, density, 0, 0);
    if (changed) save();
    rebuild();
    next(piece?.type);
    paint();
  }
  function lock() {
    const result = settle(board, piece);
    board = result.toppedOut ? createBoard(board.cols, board.rows) : result.board;
    save();
    rebuild();
    next();
  }
  function schedule() {
    clearTimeout(gravity);
    if (document.hidden || reduced.matches || paused) return;
    gravity = setTimeout(() => {
      const lower = move(board, piece, 0, 1);
      if (lower) piece = lower;
      else lock();
      paint();
      schedule();
    }, 600);
  }
  function stopInput() {
    active = false;
    document.body.classList.remove('background-active');
    playButton.setAttribute('aria-pressed', 'false');
    playButton.textContent = 'Play';
    controlOnly = false;
    clearTimeout(repeat);
    held.clear();
  }
  function startInput() {
    active = true;
    document.body.classList.add('background-active');
    playButton.setAttribute('aria-pressed', 'true');
    playButton.textContent = 'Exit game';
  }
  function updateMotionControl() {
    pauseButton.disabled = reduced.matches;
    pauseButton.textContent = reduced.matches ? 'Motion reduced' : paused ? 'Resume animation' : 'Pause animation';
  }
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('archive.motion.v1', paused ? 'paused' : 'running'); } catch {}
    updateMotionControl();
    schedule();
  });
  const actions = {
    KeyR: 'reset',
    ArrowLeft: 'left', Numpad4: 'left', ArrowRight: 'right', Numpad6: 'right',
    ArrowDown: 'soft', Numpad2: 'soft', Space: 'hard', Numpad8: 'hard',
    KeyZ: 'ccw', Numpad3: 'ccw', Numpad7: 'ccw',
    ArrowUp: 'cw', KeyX: 'cw', Numpad1: 'cw', Numpad5: 'cw', Numpad9: 'cw'
  };
  function protectedTarget(event) {
    return (event.target !== playButton && event.target.closest?.('a, button, input, textarea, select, [contenteditable], [role="button"]')) ||
      !window.getSelection().isCollapsed;
  }
  function act(action) {
    let candidate;
    if (action === 'reset') {
      clearTimeout(repeat);
      held.clear();
      controlOnly = false;
      board = createBoard(board.cols, board.rows);
      bag = [];
      save();
      rebuild();
      next();
      schedule();
    }
    else if (action === 'hard') { piece = hardDrop(board, piece); lock(); schedule(); }
    else if (action === 'cw' || action === 'ccw') candidate = rotate(board, piece, action === 'cw' ? 1 : -1);
    else candidate = move(board, piece, action === 'left' ? -1 : action === 'right' ? 1 : 0, action === 'soft' ? 1 : 0);
    if (candidate) piece = candidate;
    paint();
  }
  function repeatHeld() {
    clearTimeout(repeat);
    const keys = [...held.values()];
    const horizontal = keys.findLast(key => key.action !== 'soft');
    const vertical = keys.findLast(key => key.action === 'soft');
    const moving = [horizontal, vertical].filter(Boolean);
    if (!active || !moving.length) return;
    repeat = setTimeout(() => {
      if (!active) return;
      const now = performance.now();
      for (const key of moving) if (key.due <= now) {
        act(key.action);
        key.due = now + 45;
      }
      repeatHeld();
    }, Math.max(0, Math.min(...moving.map(key => key.due)) - performance.now()));
  }
  if (!article) {
    playButton.hidden = false;
    help.hidden = false;
    document.addEventListener('pointerdown', event => {
      if (event.target !== playButton && event.target.closest('.site-shell, .skip-link')) stopInput();
    });
    document.addEventListener('click', event => {
      if (event.target === playButton) {
        if (active) stopInput();
        else startInput();
        return;
      }
      stopInput();
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          event.target.closest('.site-shell, .skip-link') || protectedTarget(event)) return;
      document.activeElement.blur();
      startInput();
    });
    document.addEventListener('keydown', event => {
      if (!active) return;
      if (event.code === 'Escape') { stopInput(); return; }
      if (protectedTarget(event) || event.isComposing || event.altKey || event.metaKey) { stopInput(); return; }
      if (event.code === 'ControlLeft' || event.code === 'ControlRight') {
        clearTimeout(repeat);
        held.clear();
        if (active && !event.repeat) controlOnly = true;
        return;
      }
      if (event.ctrlKey || event.shiftKey) {
        controlOnly = false; clearTimeout(repeat); held.clear(); return;
      }
      const action = actions[event.code];
      if (!action) return;
      event.preventDefault();
      if (event.repeat) return;
      act(action);
      if (['left', 'right', 'soft'].includes(action)) {
        held.set(event.code, { action, due: performance.now() + (action === 'soft' ? 45 : 150) });
        repeatHeld();
      }
    });
    document.addEventListener('keyup', event => {
      if (held.delete(event.code)) repeatHeld();
      if (event.code === 'ControlLeft' || event.code === 'ControlRight') {
        if (controlOnly && active && !protectedTarget(event)) act('ccw');
        controlOnly = false;
      }
    });
    document.addEventListener('focusin', event => { if (event.target !== playButton) stopInput(); });
  }
  window.addEventListener('blur', stopInput);
  window.addEventListener('pagehide', () => { stopInput(); clearTimeout(gravity); });
  document.addEventListener('visibilitychange', () => {
    stopInput();
    if (!document.hidden) resize(true);
    else { cancelAnimationFrame(frame); frame = 0; }
    schedule();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) { resize(true); schedule(); } });
  let resizing;
  window.addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => { resize(); schedule(); }, 120);
  });
  window.addEventListener('themechange', () => { rebuild(); paint(); });
  reduced.addEventListener('change', () => { stopInput(); updateMotionControl(); schedule(); });
  resize(true);
  updateMotionControl();
  controls.hidden = false;
  schedule();
}

function makePatterns() {
  const patterns = {};
  for (const type of ['I', 'O', 'S', 'Z', 'J', 'L', 'T']) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 80;
    const c = tile.getContext('2d');
    c.fillStyle = type === 'O' ? '#000' : '#fff';
    c.fillRect(0, 0, 80, 80);
    c.strokeStyle = c.fillStyle = '#000';
    c.lineWidth = 3;
    c.beginPath();
    if (type === 'S') for (let y = 8; y < 80; y += 12) { c.moveTo(0, y); c.lineTo(80, y); }
    if (type === 'Z') for (let x = -80; x < 80; x += 14) { c.moveTo(x, 0); c.lineTo(x + 80, 80); }
    if (type === 'J') for (let y = -8; y < 80; y += 16) {
      c.moveTo(0, y);
      for (let x = 8; x <= 80; x += 8) c.lineTo(x, y + (x % 16 ? 8 : 0));
    }
    if (type === 'T') for (let y = 10; y < 80; y += 15) for (let x = 10; x < 80; x += 15) {
      c.moveTo(x + 2.5, y); c.arc(x, y, 2.5, 0, Math.PI * 2);
    }
    if (type === 'L') {
      // Order-three Hilbert curve, sampled on an 8×8 lattice.
      for (let index = 0; index < 64; index++) {
        let x = 0, y = 0, t = index;
        for (let s = 1; s < 8; s *= 2) {
          const rx = 1 & Math.floor(t / 2), ry = 1 & (t ^ rx);
          if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; }
          x += s * rx; y += s * ry; t = Math.floor(t / 4);
        }
        if (!index) c.moveTo(5 + x * 10, 5 + y * 10);
        else c.lineTo(5 + x * 10, 5 + y * 10);
      }
    }
    if (type === 'T') c.fill();
    else c.stroke();
    patterns[type] = tile;
  }
  return patterns;
}
