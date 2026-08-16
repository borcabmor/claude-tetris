'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const I = 1, O = 2, T = 3, S = 4, Z = 5, J = 6, L = 7, NUT = 8;
const PLUS = 9, U_PENT = 10, Y_PENT = 11, SINGLE = 12;
const BOMB = 13, LIGHTNING = 14, DYE = 15, GRAVITY = 16, FREEZE = 17;
const GARBAGE = 18;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#64b5f6', // J - pale blue
  '#ffb74d', // L - orange
  '#b0bec5', // Nut - steel
  '#f06292', // Plus - pink
  '#4db6ac', // U - teal
  '#ff8a65', // Y - deep orange
  '#ffd700', // Single (reward) - gold
  '#c62828', // Bomb
  '#fff176', // Lightning
  '#ab47bc', // Dye
  '#607d8b', // Gravity
  '#4fc3f7', // Freeze
  '#555566', // Garbage
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                              // O
  [[0,3,0],[3,3,3],[0,0,0]],                 // T
  [[0,4,4],[4,4,0],[0,0,0]],                 // S
  [[5,5,0],[0,5,5],[0,0,0]],                 // Z
  [[6,0,0],[6,6,6],[0,0,0]],                 // J
  [[0,0,7],[7,7,7],[0,0,0]],                 // L
  [[8,8,8],[8,0,8],[8,8,8]],                 // Nut (hueco central)
  [[0,9,0],[9,9,9],[0,9,0]],                 // Plus
  [[10,0,10],[10,10,10]],                    // U
  [[0,11],[11,11],[0,11],[0,11]],            // Y
  [[12]],                                     // Single (reward tras Tetris)
  [[13]],                                     // Bomb
  [[14]],                                     // Lightning
  [[15]],                                     // Dye
  [[16]],                                     // Gravity
  [[17]],                                     // Freeze
  null,                                        // Garbage (solo en tablero)
];

const POWER_GLYPHS = { [BOMB]: '\u{1F4A3}', [LIGHTNING]: '⚡', [DYE]: '\u{1F3A8}', [GRAVITY]: '⬇', [FREEZE]: '❄' };

const STANDARD_TYPES = [I, O, T, S, Z, J, L];
const EXTRA_TYPES = [NUT, PLUS, U_PENT, Y_PENT];
const POWER_TYPES = [BOMB, LIGHTNING, DYE, GRAVITY, FREEZE];

const LINE_SCORES = [0, 100, 300, 500, 800];
const POWERUP_LINE_INTERVAL = 5;
const QUEUE_SIZE = 6;

const CHALLENGES = {
  marathon: { name: 'Maratón', desc: 'Modo clásico sin límite' },
  lines40: { name: '40 líneas', desc: 'Limpia 40 líneas en 2 minutos', timeLimit: 120, lineTarget: 40 },
  garbage: { name: 'Basura', desc: 'Sobrevive 90s con basura cada 10s', garbageInterval: 10000, surviveTime: 90 },
  preset: { name: 'Minado', desc: 'Tablero con bloques fijos, limpia 20 líneas', lineTarget: 20, preset: true },
  invisible: { name: 'Invisible', desc: 'Piezas invisibles al tocar el suelo, limpia 20 líneas', lineTarget: 20, invisible: true },
  reverse: { name: 'Rotación inversa', desc: 'Rotación invertida desde nivel 3, limpia 20 líneas', lineTarget: 20, reverseAtLevel: 3 },
};

const ABILITIES = [
  { id: 'preview', label: 'Ver 5 piezas', desc: 'Revela la cola de piezas' },
  { id: 'swap', label: 'Cambiar pieza', desc: 'Sustituye la pieza actual' },
  { id: 'slow', label: 'Ralentizar 10s', desc: 'La caída se vuelve más lenta' },
  { id: 'undo', label: 'Deshacer', desc: 'Vuelve a la última colocación' },
];

const THEME_COLORS = {
  dark: { grid: '#22222e', highlight: 'rgba(255,255,255,0.12)' },
  light: { grid: '#d8d8e6', highlight: 'rgba(255,255,255,0.45)' },
};
const THEME_STORAGE_KEY = 'tetris-theme';
const HIGHSCORES_STORAGE_KEY = 'tetris-highscores';
const STATS_STORAGE_KEY = 'tetris-stats';
const MAX_HIGHSCORES = 5;

const SKINS = ['retro', 'neon', 'pastel', 'pixel'];
const SKIN_STORAGE_KEY = 'tetris-skin';

function shadeColor(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const target = amount >= 0 ? 255 : 0;
  const mix = c => Math.round(c + (target - c) * Math.abs(amount));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

const PASTEL_COLORS = COLORS.map(c => c ? shadeColor(c, 0.55) : null);

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeToggle = document.getElementById('theme-toggle');
const skinSelect = document.getElementById('skin-select');
const modeSelect = document.getElementById('mode-select');
const objectiveText = document.getElementById('objective-text');
const energyFillEl = document.getElementById('energy-fill');
const toastEl = document.getElementById('toast');
const queueSection = document.getElementById('queue-section');
const abilityOverlay = document.getElementById('ability-overlay');
const abilityButtonsEl = document.getElementById('ability-buttons');
const highscoreListEl = document.getElementById('highscore-list');
const overlayHighscoreListEl = document.getElementById('overlay-highscore-list');
const statBestComboEl = document.getElementById('stat-best-combo');
const statMaxLinesEl = document.getElementById('stat-max-lines');
const resetScoresBtn = document.getElementById('reset-scores-btn');
const highscoreEntryEl = document.getElementById('highscore-entry');
const playerNameInput = document.getElementById('player-name-input');
const saveScoreBtn = document.getElementById('save-score-btn');
const pauseOverlay = document.getElementById('pause-overlay');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const toggleControlsBtn = document.getElementById('toggle-controls-btn');
const pauseControlsList = document.getElementById('pause-controls-list');
const startLevelSelect = document.getElementById('start-level-select');

let board, current, queue, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let theme = 'dark';
let skin = 'retro';
let hold, canHold, energy, comboCount, backToBackTetris, lastActionWasRotate;
let powerUpLinesCounter, pendingPowerUp, pendingSingleReward, extendedPreview;
let slowMoUntil, freezeUntil, undoSnapshot, abilityMenuOpen;
let challengeKey, challenge, challengeState;
let toastTimer, audioCtx;
let runMaxCombo, pendingRunResult;
let startLevel = 1;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function makePieceOfType(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function randomPiece() {
  const pool = Math.random() < 0.2 ? EXTRA_TYPES : STANDARD_TYPES;
  return makePieceOfType(pool[Math.floor(Math.random() * pool.length)]);
}

function makePowerPiece() {
  return makePieceOfType(POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)]);
}

function isPowerType(type) {
  return type >= BOMB && type <= FREEZE;
}

function nextQueueItem() {
  if (pendingSingleReward) { pendingSingleReward = false; return makePieceOfType(SINGLE); }
  if (pendingPowerUp) { pendingPowerUp = false; return makePowerPiece(); }
  return randomPiece();
}

function fillQueue() {
  while (queue.length < QUEUE_SIZE) queue.push(nextQueueItem());
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function rotateCCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[cols - 1 - c][r] = shape[r][c];
  return result;
}

function tryRotate() {
  const reverse = challenge && challenge.reverseAtLevel && level >= challenge.reverseAtLevel;
  const rotated = reverse ? rotateCCW(current.shape) : rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastActionWasRotate = true;
      return;
    }
  }
}

function detectTSpin() {
  if (current.type !== T || !lastActionWasRotate) return false;
  const cx = current.x + 1, cy = current.y + 1;
  const corners = [[cx - 1, cy - 1], [cx + 1, cy - 1], [cx - 1, cy + 1], [cx + 1, cy + 1]];
  let occupied = 0;
  for (const [x, y] of corners) {
    if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x])) occupied++;
  }
  return occupied >= 3;
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
  if (current.type === NUT) board[current.y + 1][current.x + 1] = NUT;
}

function destroyArea3x3(cx, cy) {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && x < COLS && y >= 0 && y < ROWS) board[y][x] = 0;
    }
}

function clearRowAndColumn(cx, cy) {
  if (cy >= 0 && cy < ROWS) board[cy] = new Array(COLS).fill(0);
  if (cx >= 0 && cx < COLS) for (let y = 0; y < ROWS; y++) board[y][cx] = 0;
}

function dyeClear() {
  const colors = new Set();
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (board[y][x] && board[y][x] < BOMB) colors.add(board[y][x]);
  if (colors.size === 0) return;
  const arr = [...colors];
  const target = arr[Math.floor(Math.random() * arr.length)];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (board[y][x] === target) board[y][x] = 0;
}

function compactGravity() {
  for (let c = 0; c < COLS; c++) {
    const vals = [];
    for (let r = 0; r < ROWS; r++) if (board[r][c]) vals.push(board[r][c]);
    for (let r = 0; r < ROWS; r++) board[r][c] = 0;
    const start = ROWS - vals.length;
    for (let i = 0; i < vals.length; i++) board[start + i][c] = vals[i];
  }
}

function applyPowerEffect(type, cx, cy) {
  switch (type) {
    case BOMB: destroyArea3x3(cx, cy); showToast('¡BOMBA!'); break;
    case LIGHTNING: clearRowAndColumn(cx, cy); showToast('¡RAYO!'); break;
    case DYE: dyeClear(); showToast('¡TINTE!'); break;
    case GRAVITY: compactGravity(); showToast('¡GRAVEDAD!'); break;
    case FREEZE: freezeUntil = performance.now() + 5000; showToast('¡CONGELADO!'); break;
  }
  score += 200 * level;
  playSound('power');
}

function clearLines(isTSpin) {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }

  if (cleared === 0) {
    comboCount = 0;
    if (isTSpin) {
      score += 400 * level;
      showToast('¡T-SPIN!');
      playSound('tspin');
      updateHUD();
    }
    return;
  }

  comboCount++;
  runMaxCombo = Math.max(runMaxCombo, comboCount);
  lines += cleared;
  let gained = (LINE_SCORES[cleared] || 0) * level;
  if (isTSpin) { gained += 400 * level; showToast('¡T-SPIN!'); }

  const isTetris = cleared === 4;
  if (isTetris && backToBackTetris) { gained = Math.floor(gained * 1.5); showToast('¡B2B TETRIS!'); }
  backToBackTetris = isTetris;

  if (comboCount > 1) {
    gained += 50 * (comboCount - 1) * level;
    showToast(`¡COMBO x${comboCount}!`);
  }

  score += gained;
  energy = Math.min(100, energy + 10 * cleared);

  if (board.every(row => row.every(v => v === 0))) {
    score += 3000 * level;
    showToast('¡PERFECT CLEAR!');
  }

  powerUpLinesCounter += cleared;
  if (powerUpLinesCounter >= POWERUP_LINE_INTERVAL) {
    powerUpLinesCounter -= POWERUP_LINE_INTERVAL;
    pendingPowerUp = true;
  }
  if (isTetris) pendingSingleReward = true;

  level = startLevel + Math.floor(lines / 10);
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);

  playSound(isTetris ? 'tetris' : 'clear');
  checkChallengeProgress();
  updateHUD();
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  lastActionWasRotate = false;
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  lastActionWasRotate = false;
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function captureSnapshot() {
  return {
    board: board.map(r => [...r]),
    score, lines, level, dropInterval,
    current: { type: current.type, shape: current.shape.map(r => [...r]), x: current.x, y: current.y },
    queue: queue.map(p => ({ type: p.type, shape: p.shape.map(r => [...r]), x: p.x, y: p.y })),
    hold: hold ? { type: hold.type, shape: hold.shape.map(r => [...r]) } : null,
    canHold,
  };
}

function useUndo() {
  if (!undoSnapshot) { showToast('Nada que deshacer'); return; }
  const s = undoSnapshot;
  board = s.board.map(r => [...r]);
  score = s.score; lines = s.lines; level = s.level; dropInterval = s.dropInterval;
  current = { type: s.current.type, shape: s.current.shape.map(r => [...r]), x: s.current.x, y: s.current.y };
  queue = s.queue.map(p => ({ type: p.type, shape: p.shape.map(r => [...r]), x: p.x, y: p.y }));
  hold = s.hold ? { type: s.hold.type, shape: s.hold.shape.map(r => [...r]) } : null;
  canHold = s.canHold;
  undoSnapshot = null;
  drawNext();
  drawHold();
  updateHUD();
  showToast('¡DESHECHO!');
}

function lockPiece() {
  undoSnapshot = captureSnapshot();
  const isTSpin = detectTSpin();
  if (isPowerType(current.type)) {
    applyPowerEffect(current.type, current.x, current.y);
  } else {
    merge();
    if (current.type === SINGLE) {
      score += 500;
      showToast('¡PIEZA BONUS!');
    }
  }
  clearLines(isTSpin);
  spawn();
  updateHUD();
}

function spawn() {
  current = queue.shift();
  fillQueue();
  canHold = true;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
  drawQueueList();
}

function holdPiece() {
  if (!canHold || paused || gameOver || abilityMenuOpen) return;
  const baseCurrent = { type: current.type, shape: PIECES[current.type].map(r => [...r]) };
  if (hold === null) {
    hold = baseCurrent;
    current = queue.shift();
    fillQueue();
  } else {
    const swapped = hold;
    hold = baseCurrent;
    current = makePieceOfType(swapped.type);
  }
  canHold = false;
  if (collide(current.shape, current.x, current.y)) endGame();
  drawHold();
  playSound('hold');
  updateHUD();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  energyFillEl.style.width = energy + '%';
  energyFillEl.classList.toggle('ready', energy >= 100);
}

function roundRectPath(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function drawRetroBlock(context, px, py, size, color) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  context.fillStyle = THEME_COLORS[theme].highlight;
  context.fillRect(px + 1, py + 1, size - 2, 4);
}

function drawNeonBlock(context, px, py, size, color) {
  const baseAlpha = context.globalAlpha;
  context.fillStyle = '#08080c';
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  context.shadowColor = color;
  context.shadowBlur = size * 0.7;
  context.fillStyle = color;
  context.globalAlpha = baseAlpha * 0.55;
  context.fillRect(px + 3, py + 3, size - 6, size - 6);
  context.shadowBlur = 0;
  context.globalAlpha = baseAlpha;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.strokeRect(px + 1.5, py + 1.5, size - 3, size - 3);
}

function drawPastelBlock(context, px, py, size, color) {
  const r = size * 0.25;
  roundRectPath(context, px + 1, py + 1, size - 2, size - 2, r);
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = 'rgba(255,255,255,0.7)';
  context.lineWidth = 1.5;
  context.stroke();
}

function drawPixelBlock(context, px, py, size, color) {
  context.fillStyle = color;
  context.fillRect(px + 1, py + 1, size - 2, size - 2);
  const cell = Math.max(2, Math.floor(size / 6));
  const dark = shadeColor(color, -0.25);
  const light = shadeColor(color, 0.2);
  for (let yy = 0; yy < size - 2; yy += cell) {
    for (let xx = 0; xx < size - 2; xx += cell) {
      const checker = (Math.floor(xx / cell) + Math.floor(yy / cell)) % 2;
      context.fillStyle = checker === 0 ? light : dark;
      context.fillRect(px + 1 + xx, py + 1 + yy, cell, cell);
    }
  }
  context.strokeStyle = 'rgba(0,0,0,0.5)';
  context.lineWidth = 1;
  context.strokeRect(px + 1.5, py + 1.5, size - 3, size - 3);
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const px = x * size, py = y * size;

  context.save();
  context.globalAlpha = alpha ?? 1;
  if (skin === 'neon') drawNeonBlock(context, px, py, size, COLORS[colorIndex]);
  else if (skin === 'pastel') drawPastelBlock(context, px, py, size, PASTEL_COLORS[colorIndex]);
  else if (skin === 'pixel') drawPixelBlock(context, px, py, size, COLORS[colorIndex]);
  else drawRetroBlock(context, px, py, size, COLORS[colorIndex]);
  context.restore();

  const glyph = POWER_GLYPHS[colorIndex];
  if (glyph) {
    context.save();
    context.globalAlpha = alpha ?? 1;
    context.fillStyle = skin === 'pastel' ? '#333' : '#000';
    context.font = `${Math.floor(size * 0.6)}px sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(glyph, px + size / 2, py + size / 2 + 1);
    context.restore();
  }
}

function drawGrid() {
  ctx.strokeStyle = THEME_COLORS[theme].grid;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  const isSettled = challenge && challenge.invisible && collide(current.shape, current.x, current.y + 1);
  if (!isSettled) {
    for (let r = 0; r < current.shape.length; r++)
      for (let c = 0; c < current.shape[r].length; c++)
        drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
  }
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = queue[0].shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function drawQueueList() {
  if (!extendedPreview) return;
  for (let i = 0; i < 4; i++) {
    const c = document.getElementById(`queue-${i}`);
    if (!c) continue;
    const qctx = c.getContext('2d');
    qctx.clearRect(0, 0, c.width, c.height);
    const piece = queue[i + 1];
    if (!piece) continue;
    const NB = 10;
    const offX = Math.floor((4 - piece.shape[0].length) / 2);
    const offY = Math.floor((4 - piece.shape.length) / 2);
    for (let r = 0; r < piece.shape.length; r++)
      for (let cc = 0; cc < piece.shape[r].length; cc++)
        drawBlock(qctx, offX + cc, offY + r, piece.shape[r][cc], NB);
  }
}

function drawHold() {
  holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  holdCanvas.classList.toggle('dimmed', !canHold);
  if (!hold) return;
  const NB = 20;
  const offX = Math.floor((4 - hold.shape[0].length) / 2);
  const offY = Math.floor((4 - hold.shape.length) / 2);
  for (let r = 0; r < hold.shape.length; r++)
    for (let c = 0; c < hold.shape[r].length; c++)
      drawBlock(holdCtx, offX + c, offY + r, hold.shape[r][c], NB, canHold ? 1 : 0.35);
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

function playSound(kind) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.connect(g);
    g.connect(audioCtx.destination);
    const freqs = { clear: 440, tetris: 660, tspin: 550, power: 800, hold: 350 };
    o.frequency.value = freqs[kind] || 440;
    g.gain.value = 0.08;
    o.start();
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
    o.stop(audioCtx.currentTime + 0.25);
  } catch (e) { /* audio unavailable */ }
}

function loadHighscores() {
  try {
    const raw = JSON.parse(localStorage.getItem(HIGHSCORES_STORAGE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function saveHighscores(list) {
  localStorage.setItem(HIGHSCORES_STORAGE_KEY, JSON.stringify(list));
}

function loadStats() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATS_STORAGE_KEY));
    return { bestCombo: raw?.bestCombo || 0, maxLines: raw?.maxLines || 0 };
  } catch (e) {
    return { bestCombo: 0, maxLines: 0 };
  }
}

function saveStats(stats) {
  localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
}

function updateStatsDisplay() {
  const stats = loadStats();
  statBestComboEl.textContent = stats.bestCombo;
  statMaxLinesEl.textContent = stats.maxLines;
}

function qualifiesForHighscore(candidateScore) {
  if (candidateScore <= 0) return false;
  const list = loadHighscores();
  if (list.length < MAX_HIGHSCORES) return true;
  return candidateScore > list[list.length - 1].score;
}

function addHighscore(name, result) {
  const entry = { name: name || 'Jugador', score: result.score, lines: result.lines, combo: result.combo, date: Date.now() };
  const list = loadHighscores();
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const trimmed = list.slice(0, MAX_HIGHSCORES);
  saveHighscores(trimmed);
  return { list: trimmed, entry };
}

function renderHighscoreList(el, highlightEntry) {
  el.innerHTML = '';
  const list = loadHighscores();
  if (list.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Sin récords';
    el.appendChild(li);
    return;
  }
  list.forEach(entry => {
    const li = document.createElement('li');
    if (highlightEntry && entry.date === highlightEntry.date) li.classList.add('current-entry');
    const name = document.createElement('span');
    name.className = 'hs-name';
    name.textContent = entry.name;
    const scoreSpan = document.createElement('span');
    scoreSpan.className = 'hs-score';
    scoreSpan.textContent = entry.score.toLocaleString();
    li.appendChild(name);
    li.appendChild(scoreSpan);
    el.appendChild(li);
  });
}

function resetRecords() {
  saveHighscores([]);
  saveStats({ bestCombo: 0, maxLines: 0 });
  renderHighscoreList(highscoreListEl);
  renderHighscoreList(overlayHighscoreListEl);
  updateStatsDisplay();
}

function recordGameEnd() {
  const stats = loadStats();
  stats.bestCombo = Math.max(stats.bestCombo, runMaxCombo);
  stats.maxLines = Math.max(stats.maxLines, lines);
  saveStats(stats);
  updateStatsDisplay();

  pendingRunResult = { score, lines, combo: runMaxCombo };
  renderHighscoreList(overlayHighscoreListEl);

  if (qualifiesForHighscore(score)) {
    highscoreEntryEl.classList.remove('hidden');
    playerNameInput.value = '';
    playerNameInput.focus();
  } else {
    highscoreEntryEl.classList.add('hidden');
    pendingRunResult = null;
  }
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  recordGameEnd();
}

function winChallenge() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = '¡OBJETIVO CUMPLIDO!';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  playSound('tetris');
  recordGameEnd();
}

function failChallenge() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'DESAFÍO FALLIDO';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  recordGameEnd();
}

function addGarbageRow() {
  const gap = Math.floor(Math.random() * COLS);
  const row = new Array(COLS).fill(GARBAGE);
  row[gap] = 0;
  board.shift();
  board.push(row);
  if (collide(current.shape, current.x, current.y)) endGame();
}

function checkChallengeProgress() {
  if (!challenge || challengeKey === 'marathon') return;
  if (challenge.lineTarget && lines >= challenge.lineTarget) {
    winChallenge();
    return;
  }
  updateObjectiveHUD();
}

function updateObjectiveHUD() {
  if (!challenge || challengeKey === 'marathon') { objectiveText.textContent = '-'; return; }
  const parts = [];
  if (challenge.lineTarget) parts.push(`${lines}/${challenge.lineTarget} líneas`);
  if (challenge.timeLimit) parts.push(`${Math.ceil(challengeState.remaining ?? challenge.timeLimit)}s`);
  if (challenge.surviveTime) {
    const rem = Math.max(0, challenge.surviveTime - (performance.now() - challengeState.startTime) / 1000);
    parts.push(`${Math.ceil(rem)}s`);
  }
  objectiveText.textContent = parts.length ? parts.join(' · ') : challenge.desc;
}

function handleChallengeTick() {
  if (!challenge || challengeKey === 'marathon') return;
  const now = performance.now();
  const elapsed = (now - challengeState.startTime) / 1000;

  if (challenge.garbageInterval && now - challengeState.lastGarbage >= challenge.garbageInterval) {
    challengeState.lastGarbage = now;
    addGarbageRow();
    if (gameOver) return;
  }

  if (challenge.timeLimit) {
    challengeState.remaining = Math.max(0, challenge.timeLimit - elapsed);
    if (challengeState.remaining <= 0) {
      lines >= (challenge.lineTarget || 0) ? winChallenge() : failChallenge();
      return;
    }
  }

  if (challenge.surviveTime && elapsed >= challenge.surviveTime) {
    winChallenge();
    return;
  }

  updateObjectiveHUD();
}

function applyTheme(newTheme) {
  theme = newTheme;
  document.body.classList.toggle('light-theme', theme === 'light');
  themeToggle.checked = theme === 'light';
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

function applySkin(newSkin) {
  skin = SKINS.includes(newSkin) ? newSkin : 'retro';
  document.body.dataset.skin = skin;
  if (skinSelect) skinSelect.value = skin;
  localStorage.setItem(SKIN_STORAGE_KEY, skin);
  if (queue) {
    draw();
    drawNext();
    drawHold();
    drawQueueList();
  }
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    hidePauseMenu();
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    showPauseMenu();
  }
}

function showPauseMenu() {
  pauseControlsList.classList.add('hidden');
  toggleControlsBtn.setAttribute('aria-expanded', 'false');
  startLevelSelect.value = String(startLevel);
  pauseOverlay.classList.remove('hidden');
}

function hidePauseMenu() {
  pauseOverlay.classList.add('hidden');
}

function renderAbilityMenu() {
  abilityButtonsEl.innerHTML = '';
  ABILITIES.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'ability-btn';
    btn.innerHTML = `<span class="ability-key">${i + 1}</span><span class="ability-label">${a.label}</span><span class="ability-desc">${a.desc}</span>`;
    btn.addEventListener('click', () => useAbility(a.id));
    abilityButtonsEl.appendChild(btn);
  });
}

function openAbilityMenu() {
  if (energy < 100 || abilityMenuOpen || paused || gameOver) return;
  abilityMenuOpen = true;
  renderAbilityMenu();
  abilityOverlay.classList.remove('hidden');
}

function useAbility(id) {
  switch (id) {
    case 'preview':
      extendedPreview = true;
      queueSection.classList.remove('hidden');
      drawQueueList();
      break;
    case 'swap': {
      const fresh = randomPiece();
      if (!collide(fresh.shape, fresh.x, fresh.y)) current = fresh;
      break;
    }
    case 'slow':
      slowMoUntil = performance.now() + 10000;
      break;
    case 'undo':
      useUndo();
      break;
  }
  energy = 0;
  abilityMenuOpen = false;
  abilityOverlay.classList.add('hidden');
  updateHUD();
  lastTime = performance.now();
  playSound('power');
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;

  if (!abilityMenuOpen) {
    const now = performance.now();
    const frozen = now < freezeUntil;
    if (!frozen) {
      const interval = now < slowMoUntil ? dropInterval * 2 : dropInterval;
      dropAccum += dt;
      if (dropAccum >= interval) {
        dropAccum = 0;
        if (!collide(current.shape, current.x, current.y + 1)) {
          current.y++;
        } else {
          lockPiece();
        }
      }
    }
    handleChallengeTick();
  }

  draw();
  if (!gameOver) animId = requestAnimationFrame(loop);
}

function init(modeKey) {
  challengeKey = modeKey || (modeSelect ? modeSelect.value : 'marathon');
  challenge = CHALLENGES[challengeKey];

  board = createBoard();
  if (challenge && challenge.preset) {
    for (let r = ROWS - 4; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (Math.random() < 0.45) board[r][c] = 1 + Math.floor(Math.random() * 7);
    for (let r = 0; r < ROWS; r++)
      if (board[r].every(v => v !== 0)) board[r][Math.floor(Math.random() * COLS)] = 0;
  }

  score = 0;
  lines = 0;
  level = startLevel;
  paused = false;
  gameOver = false;
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  dropAccum = 0;
  lastTime = performance.now();

  comboCount = 0;
  runMaxCombo = 0;
  pendingRunResult = null;
  backToBackTetris = false;
  lastActionWasRotate = false;
  powerUpLinesCounter = 0;
  pendingPowerUp = false;
  pendingSingleReward = false;

  hold = null;
  canHold = true;
  energy = 0;
  extendedPreview = false;
  slowMoUntil = 0;
  freezeUntil = 0;
  undoSnapshot = null;
  abilityMenuOpen = false;

  queueSection.classList.add('hidden');
  challengeState = { startTime: performance.now(), lastGarbage: performance.now(), remaining: challenge && challenge.timeLimit };

  queue = [];
  fillQueue();
  spawn();

  updateHUD();
  updateObjectiveHUD();
  drawHold();
  overlay.classList.add('hidden');
  abilityOverlay.classList.add('hidden');
  highscoreEntryEl.classList.add('hidden');
  renderHighscoreList(highscoreListEl);
  updateStatsDisplay();
  pauseOverlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') { togglePause(); return; }

  if (abilityMenuOpen) {
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = Number(e.code.slice(-1)) - 1;
      if (ABILITIES[idx]) useAbility(ABILITIES[idx].id);
    } else if (e.code === 'Escape') {
      abilityMenuOpen = false;
      abilityOverlay.classList.add('hidden');
      lastTime = performance.now();
    }
    return;
  }

  if (e.code === 'Escape') { togglePause(); return; }

  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      lastActionWasRotate = false;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      lastActionWasRotate = false;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
    case 'KeyE':
      openAbilityMenu();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => init(modeSelect.value));

function saveCurrentHighscore() {
  if (!pendingRunResult) return;
  const { entry } = addHighscore(playerNameInput.value.trim(), pendingRunResult);
  renderHighscoreList(highscoreListEl);
  renderHighscoreList(overlayHighscoreListEl, entry);
  highscoreEntryEl.classList.add('hidden');
  pendingRunResult = null;
}

saveScoreBtn.addEventListener('click', saveCurrentHighscore);
playerNameInput.addEventListener('keydown', e => {
  if (e.code === 'Enter') saveCurrentHighscore();
});

resetScoresBtn.addEventListener('click', () => {
  if (confirm('¿Seguro que quieres resetear los récords?')) resetRecords();
});

resumeBtn.addEventListener('click', () => togglePause());

pauseRestartBtn.addEventListener('click', () => init(modeSelect.value));

toggleControlsBtn.addEventListener('click', () => {
  const isHidden = pauseControlsList.classList.toggle('hidden');
  toggleControlsBtn.setAttribute('aria-expanded', String(!isHidden));
});

startLevelSelect.addEventListener('change', () => {
  startLevel = Number(startLevelSelect.value) || 1;
});

themeToggle.addEventListener('change', () => {
  applyTheme(themeToggle.checked ? 'light' : 'dark');
});

modeSelect.addEventListener('change', () => init(modeSelect.value));

skinSelect.addEventListener('change', () => applySkin(skinSelect.value));

applyTheme(localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark');
applySkin(localStorage.getItem(SKIN_STORAGE_KEY) || 'retro');
init(modeSelect.value);
