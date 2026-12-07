#!/usr/bin/env node
"use strict";
/* Pruebas de cloud.js con fetch simulado (no toca la red) */
const Cl = require("../cloud.js");
let failed = 0;
function ok(name, cond) { if (!cond) { console.error("FAIL", name); failed++; } else console.log("ok", name); }
function mockFetch(status, body, spy) {
  return (url, opts) => { if (spy) spy.push({ url, opts }); return Promise.resolve({ ok: status === 200, status, json: () => Promise.resolve(body) }); };
}
(async () => {
  const rows = [
    { document: { fields: { name: { stringValue: "ABC" }, score: { integerValue: "500" }, ts: { timestampValue: "2026-12-07T13:00:00Z" } } } },
    { document: { fields: { name: { stringValue: "xyz" }, score: { integerValue: "400" } } } },
    { document: { fields: { name: { stringValue: "QQQ" }, score: { integerValue: "0" } } } },
    { readTime: "x" },
    { document: { fields: { name: { stringValue: "ZED" }, score: { integerValue: "90" } } } }
  ];
  const p = Cl.parseRows(rows);
  ok("parseRows filtra inválidos", p.length === 2 && p[0].initials === "ABC" && p[1].initials === "ZED");
  ok("parseRows ts", p[0].t === Date.parse("2026-12-07T13:00:00Z"));
  ok("parseRows basura", Cl.parseRows(null).length === 0);

  const spy = [];
  const top = await Cl.fetchTop("velocidad", 1000, mockFetch(200, rows, spy));
  ok("fetchTop devuelve lista", top.length === 2);
  ok("fetchTop usa colección del modo", JSON.stringify(spy[0].opts.body).indexOf("scores_velocidad") > 0);
  ok("fetchTop orderBy score desc limit 10", /DESCENDING/.test(spy[0].opts.body) && /"limit":10/.test(spy[0].opts.body));

  let err = null;
  try { await Cl.fetchTop("velocidad", 1000, mockFetch(500, {})); } catch (e) { err = e; }
  ok("fetchTop falla con HTTP 500", err && /HTTP 500/.test(err.message));
  err = null;
  try { await Cl.fetchTop("otro", 1000, mockFetch(200, [])); } catch (e) { err = e; }
  ok("modo inválido rechazado", !!err);
  err = null;
  try { await Cl.fetchTop("velocidad", 1000, () => Promise.reject(new Error("red caída"))); } catch (e) { err = e; }
  ok("sin red rechaza (el juego cae a localStorage)", err && /red/.test(err.message));

  const spy2 = [];
  ok("submit ok", (await Cl.submit("crecimiento", "ABC", 123, 1000, mockFetch(200, {}, spy2))) === true);
  const body = JSON.parse(spy2[0].opts.body).writes[0];
  ok("submit campos exactos", Object.keys(body.update.fields).sort().join() === "name,score" && body.update.fields.score.integerValue === "123");
  ok("submit ts servidor", body.updateTransforms[0].setToServerValue === "REQUEST_TIME" && body.updateTransforms[0].fieldPath === "ts");
  ok("submit colección crecimiento", /scores_crecimiento\/[A-Za-z0-9]{20}$/.test(body.update.name));
  for (const [ini, sc] of [["abc", 5], ["ABCD", 5], ["ABC", 0], ["ABC", 1000000], ["ABC", NaN], ["ABC", "5"]]) {
    err = null;
    try { await Cl.submit("velocidad", ini, sc, 1000, mockFetch(200, {})); } catch (e) { err = e; }
    ok("submit rechaza " + ini + "/" + sc, !!err);
  }
  if (failed) { console.error(failed + " fallas"); process.exit(1); }
  console.log("all tests passed");
})();
