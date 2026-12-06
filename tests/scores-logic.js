#!/usr/bin/env node
"use strict";
const S = require("../scores.js");
let failed = 0;
function ok(name, cond) { if (!cond) { console.error("FAIL", name); failed++; } else console.log("ok", name); }
function mem() { const d = {}; return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, _d: d }; }

// sanitize: basura no rompe
ok("sanitize null", S.sanitize(null).length === 0);
ok("sanitize json roto", S.sanitize("{no json").length === 0);
ok("sanitize objeto", S.sanitize('{"a":1}').length === 0);
const mixed = S.sanitize(JSON.stringify([{ initials: "abc", score: 5 }, { initials: "TOOLONG", score: 9 }, { initials: "XYZ", score: -1 }, { initials: "QQQ", score: "7" }, null, 3, { initials: "ZED", score: 12.9 }]));
ok("sanitize filtra inválidos", mixed.length === 2);
ok("sanitize ordena y normaliza", mixed[0].initials === "ZED" && mixed[0].score === 12 && mixed[1].initials === "ABC");

// orden e inserción
const st = mem();
for (let i = 1; i <= 10; i++) S.add("velocidad", "AAA", i * 10, st);
let list = S.load("velocidad", st);
ok("10 entradas", list.length === 10);
ok("orden desc", list.every((e, i) => i === 0 || list[i - 1].score >= e.score));
ok("no entra 0", !S.qualifies(list, 0));
ok("no entra menor al último", !S.qualifies(list, 10));
ok("entra mayor al último", S.qualifies(list, 11));
let r = S.add("velocidad", "JMZ", 55, st);
ok("rank 55 = 5° (idx 5)", r.rank === 5);
list = S.load("velocidad", st);
ok("sigue en 10", list.length === 10 && list[list.length - 1].score === 20);
ok("JMZ guardado", list[5].initials === "JMZ" && list[5].score === 55);
r = S.add("velocidad", "NEW", 100, st);
ok("empate va después del antiguo", r.rank === 1 && S.load("velocidad", st)[0].initials === "AAA");
ok("last initials", S.lastInitials(st) === "NEW");
ok("modos separados", S.load("crecimiento", st).length === 0);
ok("modo inválido", S.load("x", st).length === 0);

// storage corrupto
const bad = mem(); bad.setItem(S.PREFIX + "velocidad", "\u0000garbage"); bad.setItem("snake-nokia-last-initials", "12");
ok("corrupto -> vacío", S.load("velocidad", bad).length === 0);
ok("last corrupto -> AAA", S.lastInitials(bad) === "AAA");
ok("add sobre corrupto", S.add("velocidad", "ABC", 3, bad).rank === 0);
const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); } };
ok("storage que lanza", S.load("velocidad", throwing).length === 0 && S.add("velocidad", "ABC", 3, throwing).rank === 0);

// letras
ok("cycle Z->A", S.cycleLetter("Z", 1) === "A");
ok("cycle A->Z", S.cycleLetter("A", -1) === "Z");

if (failed) { console.error(failed + " failed"); process.exit(1); }
console.log("all tests passed");
