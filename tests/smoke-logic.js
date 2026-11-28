#!/usr/bin/env node
"use strict";
const C = require("../engine.js");
let failed = 0;
function eq(name, a, b) {
  if (a !== b) {
    console.error("FAIL", name, "got", a, "expected", b);
    failed++;
  } else {
    console.log("ok", name);
  }
}
function ok(name, cond) {
  if (!cond) {
    console.error("FAIL", name);
    failed++;
  } else {
    console.log("ok", name);
  }
}

// --- Velocidad: comer 5 veces sube de nivel y acelera ---
{
  const s = C.create("velocidad");
  eq("vel start level", s.level, 1);
  eq("vel start interval", C.intervalFor(s.mode, s.level), C.START_MS);
  const startLen = s.snake.length;
  for (let i = 0; i < 5; i++) {
    const head = s.snake[0];
    C.setFood(s, head.x + 1, head.y);
    C.step(s);
    ok("vel alive after eat " + (i + 1), s.alive && s.justAte);
  }
  eq("vel eaten 5", s.eaten, 5);
  eq("vel score 5", s.score, 5);
  eq("vel level 2", s.level, 2);
  ok("vel leveledUp", s.leveledUp);
  ok("vel faster", C.intervalFor(s.mode, s.level) < C.START_MS);
  ok("vel grew by 5", s.snake.length === startLen + 5);
}

// --- Crecimiento: cada GROW_EVERY ticks crece sola, velocidad fija ---
{
  const s = C.create("crecimiento");
  eq("crec interval constant L1", C.intervalFor(s.mode, 1), C.GROWTH_MS);
  eq("crec interval constant L9", C.intervalFor(s.mode, 9), C.GROWTH_MS);
  // food lejos, arriba a la izquierda, snake va a la derecha
  C.setFood(s, 0, 0);
  const startLen = s.snake.length;
  for (let i = 0; i < C.GROW_EVERY; i++) C.step(s);
  ok("crec alive", s.alive);
  eq("crec grew once without eating", s.snake.length, startLen + 1);
  eq("crec score still 0", s.score, 0);
  // come también crece
  const head = s.snake[0];
  C.setFood(s, head.x + 1, head.y);
  const len2 = s.snake.length;
  C.step(s);
  ok("crec ate", s.justAte);
  eq("crec grew on eat", s.snake.length, len2 + 1);
  eq("crec score 1", s.score, 1);
  eq("crec no level change", s.level, 1);
}

// --- Choca con la pared ---
{
  const s = C.create("velocidad");
  C.setFood(s, 0, 0);
  while (s.alive) C.step(s);
  ok("wall death", !s.alive);
}

// --- No puede revertir ---
{
  const s = C.create("velocidad");
  ok("no reverse", C.requestDir(s, "left") === false);
  ok("turn up", C.requestDir(s, "up") === true);
}

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("all tests passed");
