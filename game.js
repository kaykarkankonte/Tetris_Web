(() => {
  'use strict';

  // ── Constants ──

  const COLS = 10;
  const ROWS = 20;
  const DESKTOP_BLOCK_SIZE = 30;
  const DESKTOP_PREVIEW_BLOCK = 20;
  const MOBILE_PREVIEW_BLOCK = 12;

  const COLORS = {
    I: '#00f0ff',
    O: '#f0e000',
    T: '#b040ff',
    S: '#40e040',
    Z: '#f04040',
    J: '#4080ff',
    L: '#f0a020',
  };

  const GLOW_COLORS = {
    I: 'rgba(0,240,255,0.4)',
    O: 'rgba(240,224,0,0.4)',
    T: 'rgba(176,64,255,0.4)',
    S: 'rgba(64,224,64,0.4)',
    Z: 'rgba(240,64,64,0.4)',
    J: 'rgba(64,128,255,0.4)',
    L: 'rgba(240,160,32,0.4)',
  };

  const SHAPES = {
    I: [
      [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
      [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
      [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
      [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]],
    ],
    O: [
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
      [[1,1],[1,1]],
    ],
    T: [
      [[0,1,0],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,1],[0,1,0]],
      [[0,1,0],[1,1,0],[0,1,0]],
    ],
    S: [
      [[0,1,1],[1,1,0],[0,0,0]],
      [[0,1,0],[0,1,1],[0,0,1]],
      [[0,0,0],[0,1,1],[1,1,0]],
      [[1,0,0],[1,1,0],[0,1,0]],
    ],
    Z: [
      [[1,1,0],[0,1,1],[0,0,0]],
      [[0,0,1],[0,1,1],[0,1,0]],
      [[0,0,0],[1,1,0],[0,1,1]],
      [[0,1,0],[1,1,0],[1,0,0]],
    ],
    J: [
      [[1,0,0],[1,1,1],[0,0,0]],
      [[0,1,1],[0,1,0],[0,1,0]],
      [[0,0,0],[1,1,1],[0,0,1]],
      [[0,1,0],[0,1,0],[1,1,0]],
    ],
    L: [
      [[0,0,1],[1,1,1],[0,0,0]],
      [[0,1,0],[0,1,0],[0,1,1]],
      [[0,0,0],[1,1,1],[1,0,0]],
      [[1,1,0],[0,1,0],[0,1,0]],
    ],
  };

  const WALL_KICKS = {
    normal: [
      [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
      [[0,0],[1,0],[1,-1],[0,2],[1,2]],
      [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
      [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
    ],
    reverse: [
      [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
      [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
      [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
      [[0,0],[1,0],[1,-1],[0,2],[1,2]],
    ],
  };

  const WALL_KICKS_I = {
    normal: [
      [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
      [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
      [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
      [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
    ],
    reverse: [
      [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
      [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
      [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
      [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
    ],
  };

  const SCORE_TABLE = [0, 100, 300, 500, 800];
  const LEVEL_SPEEDS = [
    800, 720, 630, 550, 470, 380, 300, 220, 150, 100,
    80, 60, 50, 40, 30, 20, 15, 10, 8, 5, 3,
  ];

  const PIECE_TYPES = ['I','O','T','S','Z','J','L'];

  // ── Mobile detection ──

  function isMobile() {
    return window.innerWidth <= 700;
  }

  // ── Audio ──

  class SFX {
    constructor() {
      this.ctx = null;
      this._init();
    }

    _init() {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }

    _resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    _tone(freq, duration, type = 'square', vol = 0.08) {
      if (!this.ctx) return;
      this._resume();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    }

    move()    { this._tone(200, 0.05); }
    rotate()  { this._tone(300, 0.08); }
    drop()    { this._tone(150, 0.15, 'triangle', 0.12); }
    clear()   { this._tone(520, 0.2, 'sine', 0.1); }
    tetris()  {
      this._tone(520, 0.15, 'sine', 0.12);
      setTimeout(() => this._tone(660, 0.15, 'sine', 0.12), 100);
      setTimeout(() => this._tone(784, 0.25, 'sine', 0.12), 200);
    }
    hold()    { this._tone(250, 0.06, 'sine'); }
    gameOver() {
      this._tone(200, 0.3, 'sawtooth', 0.1);
      setTimeout(() => this._tone(150, 0.4, 'sawtooth', 0.1), 250);
    }
  }

  // ── Bag Randomizer ──

  function createBag() {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }

  // ── Board ──

  class Board {
    constructor() {
      this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }

    isValid(shape, px, py) {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue;
          const x = px + c;
          const y = py + r;
          if (x < 0 || x >= COLS || y >= ROWS) return false;
          if (y >= 0 && this.grid[y][x]) return false;
        }
      }
      return true;
    }

    lock(piece) {
      const shape = piece.getShape();
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue;
          const y = piece.y + r;
          const x = piece.x + c;
          if (y < 0) return true;
          this.grid[y][x] = piece.type;
        }
      }
      return false;
    }

    clearLines() {
      const cleared = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        if (this.grid[r].every(cell => cell !== null)) {
          cleared.push(r);
        }
      }
      if (cleared.length === 0) return [];
      for (const row of cleared) {
        this.grid.splice(row, 1);
        this.grid.unshift(Array(COLS).fill(null));
      }
      return cleared;
    }

    reset() {
      for (let r = 0; r < ROWS; r++) {
        this.grid[r].fill(null);
      }
    }
  }

  // ── Piece ──

  class Piece {
    constructor(type) {
      this.type = type;
      this.rotation = 0;
      const shape = this.getShape();
      this.x = Math.floor((COLS - shape[0].length) / 2);
      this.y = -1;
    }

    getShape() {
      return SHAPES[this.type][this.rotation];
    }

    clone() {
      const p = new Piece(this.type);
      p.rotation = this.rotation;
      p.x = this.x;
      p.y = this.y;
      return p;
    }
  }

  // ── Renderer ──

  class Renderer {
    constructor(canvas, holdCanvas, nextCanvas, holdCanvasM, nextCanvasM) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');

      this.holdCanvas = holdCanvas;
      this.holdCtx = holdCanvas.getContext('2d');
      this.nextCanvas = nextCanvas;
      this.nextCtx = nextCanvas.getContext('2d');

      this.holdCanvasM = holdCanvasM;
      this.holdCtxM = holdCanvasM ? holdCanvasM.getContext('2d') : null;
      this.nextCanvasM = nextCanvasM;
      this.nextCtxM = nextCanvasM ? nextCanvasM.getContext('2d') : null;

      this.blockSize = DESKTOP_BLOCK_SIZE;
      this._resize();
    }

    _resize() {
      if (isMobile()) {
        const statsH = document.getElementById('mobile-stats')?.offsetHeight || 70;
        const controlsH = document.getElementById('mobile-controls')?.offsetHeight || 180;
        const availH = window.innerHeight - statsH - controlsH - 12;
        const availW = window.innerWidth - 8;

        const bsFromW = Math.floor(availW / COLS);
        const bsFromH = Math.floor(availH / ROWS);
        this.blockSize = Math.max(8, Math.min(bsFromW, bsFromH));
      } else {
        this.blockSize = DESKTOP_BLOCK_SIZE;
      }

      this.canvas.width = COLS * this.blockSize;
      this.canvas.height = ROWS * this.blockSize;
    }

    clear() {
      this.ctx.fillStyle = '#08080e';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this._drawGrid();
    }

    _drawGrid() {
      this.ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      this.ctx.lineWidth = 0.5;
      const bs = this.blockSize;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          this.ctx.strokeRect(c * bs, r * bs, bs, bs);
        }
      }
    }

    drawBoard(board) {
      const bs = this.blockSize;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (board.grid[r][c]) {
            this._drawBlock(this.ctx, c, r, board.grid[r][c], bs);
          }
        }
      }
    }

    drawPiece(piece) {
      const shape = piece.getShape();
      const bs = this.blockSize;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            this._drawBlock(this.ctx, piece.x + c, piece.y + r, piece.type, bs);
          }
        }
      }
    }

    drawGhost(piece, board) {
      const ghost = piece.clone();
      while (board.isValid(ghost.getShape(), ghost.x, ghost.y + 1)) {
        ghost.y++;
      }
      const shape = ghost.getShape();
      const bs = this.blockSize;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) {
            const x = (ghost.x + c) * bs;
            const y = (ghost.y + r) * bs;
            this.ctx.strokeStyle = COLORS[ghost.type];
            this.ctx.globalAlpha = 0.25;
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x + 2, y + 2, bs - 4, bs - 4);
            this.ctx.globalAlpha = 1;
          }
        }
      }
    }

    drawPreview(ctx, canvas, type, previewBlock) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!type) return;
      const shape = SHAPES[type][0];
      const rows = shape.length;
      const cols = shape[0].length;
      const offsetX = (canvas.width - cols * previewBlock) / 2;
      const offsetY = (canvas.height - rows * previewBlock) / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (shape[r][c]) {
            this._drawBlockAt(ctx, offsetX + c * previewBlock, offsetY + r * previewBlock, type, previewBlock);
          }
        }
      }
    }

    drawHold(type) {
      this.drawPreview(this.holdCtx, this.holdCanvas, type, DESKTOP_PREVIEW_BLOCK);
      if (this.holdCtxM) {
        this.drawPreview(this.holdCtxM, this.holdCanvasM, type, MOBILE_PREVIEW_BLOCK);
      }
    }

    drawNext(type) {
      this.drawPreview(this.nextCtx, this.nextCanvas, type, DESKTOP_PREVIEW_BLOCK);
      if (this.nextCtxM) {
        this.drawPreview(this.nextCtxM, this.nextCanvasM, type, MOBILE_PREVIEW_BLOCK);
      }
    }

    drawLineClearFlash(rows, progress) {
      const bs = this.blockSize;
      this.ctx.globalAlpha = 1 - progress;
      this.ctx.fillStyle = '#ffffff';
      for (const r of rows) {
        this.ctx.fillRect(0, r * bs, COLS * bs, bs);
      }
      this.ctx.globalAlpha = 1;
    }

    _drawBlock(ctx, col, row, type, size) {
      if (row < 0) return;
      this._drawBlockAt(ctx, col * size, row * size, type, size);
    }

    _drawBlockAt(ctx, x, y, type, size) {
      const color = COLORS[type];
      const glow = GLOW_COLORS[type];
      const inset = size > 15 ? 1 : 0.5;

      ctx.fillStyle = color;
      ctx.shadowColor = glow;
      ctx.shadowBlur = size > 15 ? 6 : 3;
      ctx.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
      ctx.shadowBlur = 0;

      const hlW = Math.max(1, Math.round(size * 0.1));
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + inset, y + inset, size - inset * 2, hlW);
      ctx.fillRect(x + inset, y + inset, hlW, size - inset * 2);

      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + inset, y + size - inset - hlW, size - inset * 2, hlW);
      ctx.fillRect(x + size - inset - hlW, y + inset, hlW, size - inset * 2);
    }
  }

  // ── Particles ──

  function spawnParticles(canvasRect, rows, blockSize) {
    const container = document.getElementById('particles-container');
    const count = rows.length * 20;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const row = rows[Math.floor(Math.random() * rows.length)];
      const x = canvasRect.left + Math.random() * canvasRect.width;
      const y = canvasRect.top + row * blockSize + blockSize / 2;
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      const hue = Math.random() * 360;
      p.style.background = `hsl(${hue}, 100%, 60%)`;
      p.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px');
      p.style.setProperty('--dy', (Math.random() - 0.5) * 200 - 60 + 'px');
      container.appendChild(p);
      setTimeout(() => p.remove(), 1000);
    }
  }

  // ── Score Popup ──

  function showScorePopup(container, points, canvasRect) {
    const el = document.createElement('div');
    el.className = 'score-popup';
    el.textContent = '+' + points;
    el.style.left = canvasRect.width / 2 - 30 + 'px';
    el.style.top = canvasRect.height / 2 + 'px';
    container.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // ── Game ──

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new Renderer(
        this.canvas,
        document.getElementById('hold-canvas'),
        document.getElementById('next-canvas'),
        document.getElementById('hold-canvas-m'),
        document.getElementById('next-canvas-m'),
      );
      this.audio = new SFX();
      this.board = new Board();

      this.scoreEl = document.getElementById('score-display');
      this.levelEl = document.getElementById('level-display');
      this.linesEl = document.getElementById('lines-display');
      this.scoreElM = document.getElementById('score-display-m');
      this.levelElM = document.getElementById('level-display-m');
      this.linesElM = document.getElementById('lines-display-m');

      this.overlayStart    = document.getElementById('overlay-start');
      this.overlayPause    = document.getElementById('overlay-pause');
      this.overlayGameover = document.getElementById('overlay-gameover');

      this.state = 'menu';
      this.score = 0;
      this.level = 1;
      this.lines = 0;
      this.current = null;
      this.holdType = null;
      this.holdUsed = false;
      this.bag = [];
      this.nextType = null;

      this.dropInterval = LEVEL_SPEEDS[0];
      this.dropTimer = 0;
      this.lastTime = 0;

      this.clearingRows = null;
      this.clearProgress = 0;

      this.das = { left: 0, right: 0, down: 0 };
      this.dasDelay = 170;
      this.dasRepeat = 50;
      this.keys = {};

      this._touchRepeatTimers = {};

      this._bindInputs();
      this._bindResize();
      this._bindTouchGestures();
      this._preventTouchDefaults();
      this._bindOrientationLock();
      this._raf = this._loop.bind(this);
      requestAnimationFrame(this._raf);
    }

    // ── Resize ──

    _bindResize() {
      let timeout;
      window.addEventListener('resize', () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          this.renderer._resize();
          if (this.holdType) this.renderer.drawHold(this.holdType);
          if (this.nextType) this.renderer.drawNext(this.nextType);
        }, 100);
      });
    }

    // ── Orientation lock (pause on landscape) ──

    _bindOrientationLock() {
      const check = () => {
        const isLandscape = window.innerWidth > window.innerHeight && window.innerWidth <= 900;
        if (isLandscape && this.state === 'playing') {
          this._togglePause();
        }
      };

      window.addEventListener('resize', check);
      if (screen.orientation) {
        screen.orientation.addEventListener('change', check);
      }
    }

    // ── Prevent touch scroll / zoom ──

    _preventTouchDefaults() {
      document.addEventListener('touchmove', (e) => {
        if (e.touches.length > 1 || e.scale !== undefined && e.scale !== 1) {
          e.preventDefault();
        }
        e.preventDefault();
      }, { passive: false });

      document.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) {
          e.preventDefault();
        }
      }, { passive: false });

      document.addEventListener('gesturestart', (e) => e.preventDefault());
      document.addEventListener('gesturechange', (e) => e.preventDefault());
      document.addEventListener('gestureend', (e) => e.preventDefault());

      document.addEventListener('dblclick', (e) => {
        if (isMobile()) e.preventDefault();
      });
    }

    // ── Input ──

    _bindInputs() {
      document.addEventListener('keydown', (e) => {
        if (e.repeat && (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'z' || e.key === 'c' || e.key === 'Shift')) return;
        this.keys[e.key] = true;
        this._handleKey(e.key, e);
      });

      document.addEventListener('keyup', (e) => {
        this.keys[e.key] = false;
        if (e.key === 'ArrowLeft')  this.das.left = 0;
        if (e.key === 'ArrowRight') this.das.right = 0;
        if (e.key === 'ArrowDown')  this.das.down = 0;
      });

      // Mobile buttons with auto-repeat for directional keys
      const bindRepeat = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;

        const startAction = (e) => {
          e.preventDefault();
          el.classList.add('pressed');
          this._handleKey(key);
          this._clearRepeat(id);
          this._touchRepeatTimers[id] = {
            timeout: setTimeout(() => {
              this._touchRepeatTimers[id].interval = setInterval(() => {
                this._handleKey(key);
              }, this.dasRepeat);
            }, this.dasDelay),
          };
        };

        const stopAction = (e) => {
          e.preventDefault();
          el.classList.remove('pressed');
          this._clearRepeat(id);
        };

        el.addEventListener('touchstart', startAction, { passive: false });
        el.addEventListener('touchend', stopAction, { passive: false });
        el.addEventListener('touchcancel', stopAction, { passive: false });
        el.addEventListener('mousedown', startAction);
        el.addEventListener('mouseup', stopAction);
        el.addEventListener('mouseleave', stopAction);
      };

      const bindSingle = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        const action = (e) => {
          e.preventDefault();
          el.classList.add('pressed');
          this._handleKey(key);
          setTimeout(() => el.classList.remove('pressed'), 120);
        };
        el.addEventListener('touchstart', action, { passive: false });
        el.addEventListener('mousedown', action);
      };

      bindRepeat('btn-left',  'ArrowLeft');
      bindRepeat('btn-right', 'ArrowRight');
      bindRepeat('btn-down',  'ArrowDown');
      bindSingle('btn-rotate', 'ArrowUp');
      bindSingle('btn-drop',   ' ');
      bindSingle('btn-hold',   'c');
      bindSingle('btn-pause',  'p');

      this.overlayStart.addEventListener('click', () => this._handleKey('Enter'));
      this.overlayGameover.addEventListener('click', () => this._handleKey('Enter'));
    }

    _clearRepeat(id) {
      const t = this._touchRepeatTimers[id];
      if (!t) return;
      clearTimeout(t.timeout);
      if (t.interval) clearInterval(t.interval);
      delete this._touchRepeatTimers[id];
    }

    // ── Swipe Gestures on Canvas ──

    _bindTouchGestures() {
      let startX, startY, startTime;
      const SWIPE_THRESHOLD = 30;
      const TAP_THRESHOLD = 15;
      const SWIPE_MAX_TIME = 400;

      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        startX = t.clientX;
        startY = t.clientY;
        startTime = Date.now();
      }, { passive: false });

      this.canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        if (startX == null) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        const elapsed = Date.now() - startTime;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        if (elapsed > SWIPE_MAX_TIME) {
          startX = null;
          return;
        }

        if (absDx < TAP_THRESHOLD && absDy < TAP_THRESHOLD) {
          this._handleKey('ArrowUp');
        } else if (absDx > absDy && absDx > SWIPE_THRESHOLD) {
          this._handleKey(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
        } else if (absDy > SWIPE_THRESHOLD) {
          if (dy > 0) {
            this._handleKey('ArrowDown');
          } else {
            this._handleKey(' ');
          }
        }

        startX = null;
      }, { passive: false });
    }

    _handleKey(key, e) {
      if (this.state === 'menu') {
        if (key === 'Enter' || key === ' ') {
          this.audio._resume();
          this._startGame();
        }
        return;
      }

      if (this.state === 'gameover') {
        if (key === 'Enter' || key === ' ') {
          this._startGame();
        }
        return;
      }

      if (key === 'p' || key === 'P' || key === 'Escape') {
        this._togglePause();
        return;
      }

      if (this.state !== 'playing' || this.clearingRows) return;

      if (e) e.preventDefault();

      switch (key) {
        case 'ArrowLeft':
          this._move(-1, 0);
          this.das.left = -this.dasDelay;
          break;
        case 'ArrowRight':
          this._move(1, 0);
          this.das.right = -this.dasDelay;
          break;
        case 'ArrowDown':
          this._softDrop();
          this.das.down = -this.dasDelay;
          break;
        case 'ArrowUp':
          this._rotate(1);
          break;
        case 'z': case 'Z':
          this._rotate(-1);
          break;
        case ' ':
          this._hardDrop();
          break;
        case 'c': case 'C': case 'Shift':
          this._hold();
          break;
      }
    }

    // ── Game Flow ──

    _startGame() {
      this.board.reset();
      this.score = 0;
      this.level = 1;
      this.lines = 0;
      this.holdType = null;
      this.holdUsed = false;
      this.bag = [];
      this.clearingRows = null;
      this.dropInterval = LEVEL_SPEEDS[0];
      this.dropTimer = 0;

      this.renderer._resize();
      this._updateUI();
      this.renderer.drawHold(null);
      this._nextPiece();
      this._spawnPiece();

      this.overlayStart.classList.remove('active');
      this.overlayGameover.classList.remove('active');
      this.overlayPause.classList.remove('active');
      this.state = 'playing';
    }

    _togglePause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.overlayPause.classList.add('active');
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.overlayPause.classList.remove('active');
        this.lastTime = performance.now();
      }
    }

    _gameOver() {
      this.state = 'gameover';
      this.audio.gameOver();
      document.getElementById('final-score').textContent = this.score;
      document.getElementById('final-level').textContent = this.level;
      document.getElementById('final-lines').textContent = this.lines;
      this.overlayGameover.classList.add('active');
    }

    // ── Pieces ──

    _nextPiece() {
      if (this.bag.length === 0) {
        this.bag = createBag();
      }
      this.nextType = this.bag.pop();
      this.renderer.drawNext(this.nextType);
    }

    _spawnPiece() {
      this.current = new Piece(this.nextType);
      this._nextPiece();
      this.holdUsed = false;
      this.dropTimer = 0;

      if (!this.board.isValid(this.current.getShape(), this.current.x, this.current.y)) {
        this.board.lock(this.current);
        this._gameOver();
      }
    }

    // ── Movement ──

    _move(dx, dy) {
      if (!this.current) return false;
      const shape = this.current.getShape();
      if (this.board.isValid(shape, this.current.x + dx, this.current.y + dy)) {
        this.current.x += dx;
        this.current.y += dy;
        if (dx !== 0) this.audio.move();
        return true;
      }
      return false;
    }

    _rotate(dir) {
      if (!this.current) return;
      const oldRot = this.current.rotation;
      const newRot = (oldRot + dir + 4) % 4;
      this.current.rotation = newRot;
      const shape = this.current.getShape();

      const kicks = this.current.type === 'I'
        ? (dir === 1 ? WALL_KICKS_I.normal[oldRot] : WALL_KICKS_I.reverse[oldRot])
        : (dir === 1 ? WALL_KICKS.normal[oldRot] : WALL_KICKS.reverse[oldRot]);

      for (const [kx, ky] of kicks) {
        if (this.board.isValid(shape, this.current.x + kx, this.current.y - ky)) {
          this.current.x += kx;
          this.current.y -= ky;
          this.audio.rotate();
          return;
        }
      }
      this.current.rotation = oldRot;
    }

    _softDrop() {
      if (this._move(0, 1)) {
        this.score += 1;
        this.dropTimer = 0;
        this._updateScore();
      }
    }

    _hardDrop() {
      if (!this.current) return;
      let dist = 0;
      while (this._move(0, 1)) dist++;
      this.score += dist * 2;
      this._updateScore();
      this.audio.drop();
      this._lockPiece();
    }

    _hold() {
      if (!this.current || this.holdUsed) return;
      this.audio.hold();
      const type = this.current.type;
      if (this.holdType) {
        this.current = new Piece(this.holdType);
        this.holdType = type;
      } else {
        this.holdType = type;
        this._spawnPiece();
      }
      this.holdUsed = true;
      this.renderer.drawHold(this.holdType);
    }

    _lockPiece() {
      const topOut = this.board.lock(this.current);
      if (topOut) {
        this._gameOver();
        return;
      }

      const cleared = this.board.clearLines();
      if (cleared.length > 0) {
        const points = SCORE_TABLE[cleared.length] * this.level;
        this.score += points;
        this.lines += cleared.length;
        this.level = Math.floor(this.lines / 10) + 1;
        this.dropInterval = LEVEL_SPEEDS[Math.min(this.level - 1, LEVEL_SPEEDS.length - 1)];

        this._updateUI();

        if (cleared.length === 4) {
          this.audio.tetris();
          spawnParticles(this.canvas.getBoundingClientRect(), cleared, this.renderer.blockSize);
        } else {
          this.audio.clear();
        }

        showScorePopup(
          document.getElementById('center-panel'),
          points,
          this.canvas.getBoundingClientRect()
        );

        this.clearingRows = cleared;
        this.clearProgress = 0;
        this.current = null;
      } else {
        this._spawnPiece();
      }
    }

    // ── UI ──

    _updateScore() {
      this.scoreEl.textContent = this.score;
      if (this.scoreElM) this.scoreElM.textContent = this.score;
    }

    _updateUI() {
      this.scoreEl.textContent = this.score;
      this.levelEl.textContent = this.level;
      this.linesEl.textContent = this.lines;
      if (this.scoreElM) this.scoreElM.textContent = this.score;
      if (this.levelElM) this.levelElM.textContent = this.level;
      if (this.linesElM) this.linesElM.textContent = this.lines;
    }

    // ── DAS ──

    _handleDAS(dt) {
      const process = (key, dir) => {
        if (!this.keys[key]) return;
        this.das[dir] += dt;
        if (this.das[dir] >= 0) {
          if (dir === 'down') {
            this._softDrop();
          } else {
            this._move(dir === 'left' ? -1 : 1, 0);
          }
          this.das[dir] -= this.dasRepeat;
        }
      };
      process('ArrowLeft', 'left');
      process('ArrowRight', 'right');
      process('ArrowDown', 'down');
    }

    // ── Game Loop ──

    _loop(now) {
      requestAnimationFrame(this._raf);

      if (this.state !== 'playing') {
        this.lastTime = now;
        return;
      }

      const dt = now - this.lastTime;
      this.lastTime = now;

      if (this.clearingRows) {
        this.clearProgress += dt / 300;
        if (this.clearProgress >= 1) {
          this.clearingRows = null;
          this._spawnPiece();
        }
      }

      if (this.current && !this.clearingRows) {
        this._handleDAS(dt);
        this.dropTimer += dt;
        if (this.dropTimer >= this.dropInterval) {
          this.dropTimer = 0;
          if (!this._move(0, 1)) {
            this._lockPiece();
          }
        }
      }

      this.renderer.clear();
      this.renderer.drawBoard(this.board);

      if (this.clearingRows) {
        this.renderer.drawLineClearFlash(this.clearingRows, this.clearProgress);
      }

      if (this.current) {
        this.renderer.drawGhost(this.current, this.board);
        this.renderer.drawPiece(this.current);
      }
    }
  }

  // ── Start ──

  new Game();
})();
