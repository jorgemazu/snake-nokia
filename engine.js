/* Snake Nokia v1.2.0 — lógica pura, usable en el navegador y en Node */
(function (root) {
  "use strict";

  var COLS = 15;
  var ROWS = 17;
  var FOOD_PER_LEVEL = 5;
  var START_MS = 210;
  var MIN_MS = 70;
  var MS_PER_LEVEL = 24;
  var GROWTH_MS = 180;
  var GROW_EVERY = 6;
  var START_LEN = 3;

  var DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  var OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

  function intervalFor(mode, level) {
    if (mode === "crecimiento") return GROWTH_MS;
    return Math.max(MIN_MS, START_MS - (level - 1) * MS_PER_LEVEL);
  }

  function keyOf(p) {
    return p.x + "," + p.y;
  }

  function create(mode) {
    var midY = Math.floor(ROWS / 2);
    var midX = Math.floor(COLS / 2);
    var snake = [];
    var i;
    for (i = 0; i < START_LEN; i++) {
      snake.push({ x: midX - i, y: midY });
    }
    var state = {
      mode: mode,
      snake: snake,
      dir: "right",
      queued: [],
      food: null,
      eaten: 0,
      score: 0,
      level: 1,
      ticks: 0,
      alive: true,
      won: false,
      justAte: false,
      justGrew: false,
      leveledUp: false
    };
    placeFood(state);
    return state;
  }

  function placeFood(state) {
    var taken = {};
    var i, x, y, free;
    for (i = 0; i < state.snake.length; i++) {
      taken[keyOf(state.snake[i])] = true;
    }
    free = [];
    for (y = 0; y < ROWS; y++) {
      for (x = 0; x < COLS; x++) {
        if (!taken[x + "," + y]) free.push({ x: x, y: y });
      }
    }
    if (!free.length) {
      state.food = null;
      state.won = true;
      return;
    }
    state.food = free[Math.floor(Math.random() * free.length)];
  }

  function setFood(state, x, y) {
    state.food = { x: x, y: y };
    state.won = false;
  }

  function requestDir(state, dir) {
    if (!DIRS[dir] || !state.alive || state.won) return false;
    var last = state.queued.length ? state.queued[state.queued.length - 1] : state.dir;
    if (dir === last || OPPOSITE[dir] === last) return false;
    if (state.queued.length >= 2) state.queued.shift();
    state.queued.push(dir);
    return true;
  }

  function step(state) {
    state.justAte = false;
    state.justGrew = false;
    state.leveledUp = false;
    if (!state.alive || state.won) return state;

    if (state.queued.length) {
      var next = state.queued.shift();
      if (OPPOSITE[next] !== state.dir) state.dir = next;
    }

    var d = DIRS[state.dir];
    var head = state.snake[0];
    var nx = head.x + d.x;
    var ny = head.y + d.y;

    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
      state.alive = false;
      return state;
    }

    state.ticks += 1;
    var willEat = !!(state.food && nx === state.food.x && ny === state.food.y);
    var autoGrow = state.mode === "crecimiento" && state.ticks % GROW_EVERY === 0;
    var growing = willEat || autoGrow;

    var limit = growing ? state.snake.length : state.snake.length - 1;
    var i;
    for (i = 0; i < limit; i++) {
      if (state.snake[i].x === nx && state.snake[i].y === ny) {
        state.alive = false;
        return state;
      }
    }

    state.snake.unshift({ x: nx, y: ny });
    if (!growing) {
      state.snake.pop();
    } else {
      state.justGrew = true;
    }

    if (willEat) {
      state.justAte = true;
      state.eaten += 1;
      state.score += 1;
      if (state.mode === "velocidad") {
        var prev = state.level;
        state.level = Math.floor(state.eaten / FOOD_PER_LEVEL) + 1;
        if (state.level > prev) state.leveledUp = true;
      }
      placeFood(state);
    }
    return state;
  }

  var SnakeCore = {
    COLS: COLS,
    ROWS: ROWS,
    FOOD_PER_LEVEL: FOOD_PER_LEVEL,
    START_MS: START_MS,
    MIN_MS: MIN_MS,
    MS_PER_LEVEL: MS_PER_LEVEL,
    GROWTH_MS: GROWTH_MS,
    GROW_EVERY: GROW_EVERY,
    START_LEN: START_LEN,
    create: create,
    step: step,
    requestDir: requestDir,
    intervalFor: intervalFor,
    setFood: setFood,
    placeFood: placeFood
  };

  root.SnakeCore = SnakeCore;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = SnakeCore;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
