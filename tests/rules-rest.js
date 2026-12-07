/* Prueba de reglas Firestore por REST. Uso: node tests/rules-rest.js <apiKey> [scores_velocidad|scores_crecimiento]  (o env FB_API_KEY) */
var PROJECT = "snake-nokia-jorge";
var KEY = process.argv[2] || process.env.FB_API_KEY;
var BASE = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents";
var COLL = process.argv[3] || "scores_velocidad";
var fails = 0;
function ok(name, cond, extra) { console.log((cond ? "OK   " : "FAIL ") + name + (extra ? " -> " + extra : "")); if (!cond) fails++; }
function req(method, path, body) {
  return fetch(BASE + path + (path.indexOf("?") < 0 ? "?" : "&") + "key=" + KEY, {
    method: method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined
  }).then(function (r) { return r.text().then(function (t) { return { status: r.status, text: t }; }); });
}
function commit(writes) {
  return fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents:commit?key=" + KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ writes: writes })
  }).then(function (r) { return r.text().then(function (t) { return { status: r.status, text: t }; }); });
}
var name0 = "projects/" + PROJECT + "/databases/(default)/documents/" + COLL + "/";
function createW(id, fields, withTs) {
  var f = fields; 
  var w = { update: { name: name0 + id, fields: f }, currentDocument: { exists: false } };
  if (withTs !== false) w.updateTransforms = [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }];
  return w;
}
function q(limit) {
  return fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents:runQuery?key=" + KEY, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: COLL }], orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }], limit: limit } })
  }).then(function (r) { return r.text().then(function (t) { return { status: r.status, text: t }; }); });
}
(async function () {
  var id = "pruebareglas" + Date.now();
  var good = { name: { stringValue: "ZZZ" }, score: { integerValue: "777" } };
  var r = await commit([createW(id, good)]);
  ok("create valido", r.status === 200, r.status);
  r = await q(10);
  ok("lectura top con limit 10", r.status === 200 && r.text.indexOf(id) >= 0, r.status);
  r = await q(500);
  ok("lectura con limit 500 rechazada", r.status === 403, r.status);
  r = await req("GET", "/" + COLL);
  ok("list sin limit rechazado", r.status === 403, r.status);
  r = await commit([{ update: { name: name0 + id, fields: { name: { stringValue: "AAA" }, score: { integerValue: "999" } } }, updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }] }]);
  ok("update rechazado", r.status === 403, r.status);
  r = await commit([{ delete: name0 + id }]);
  ok("delete rechazado", r.status === 403, r.status);
  var bad = [
    ["nombre minusculas", { name: { stringValue: "abc" }, score: { integerValue: "5" } }],
    ["nombre 4 letras", { name: { stringValue: "ABCD" }, score: { integerValue: "5" } }],
    ["nombre con numero", { name: { stringValue: "AB1" }, score: { integerValue: "5" } }],
    ["nombre no string", { name: { integerValue: "123" }, score: { integerValue: "5" } }],
    ["score 0", { name: { stringValue: "ABC" }, score: { integerValue: "0" } }],
    ["score 1000000", { name: { stringValue: "ABC" }, score: { integerValue: "1000000" } }],
    ["score negativo", { name: { stringValue: "ABC" }, score: { integerValue: "-4" } }],
    ["score decimal", { name: { stringValue: "ABC" }, score: { doubleValue: 12.5 } }],
    ["score string", { name: { stringValue: "ABC" }, score: { stringValue: "50" } }],
    ["campo extra", { name: { stringValue: "ABC" }, score: { integerValue: "5" }, x: { stringValue: "y" } }],
    ["falta score", { name: { stringValue: "ABC" } }]
  ];
  for (var i = 0; i < bad.length; i++) {
    r = await commit([createW("malo" + Date.now() + i, bad[i][1])]);
    ok("create invalido rechazado: " + bad[i][0], r.status === 403, r.status);
  }
  r = await commit([createW("sints" + Date.now(), good, false)]);
  ok("create sin ts rechazado", r.status === 403, r.status);
  r = await commit([{ update: { name: name0 + "tsfalso" + Date.now(), fields: { name: { stringValue: "ABC" }, score: { integerValue: "5" }, ts: { timestampValue: "2020-01-01T00:00:00Z" } } }, currentDocument: { exists: false } }]);
  ok("create con ts falso rechazado", r.status === 403, r.status);
  r = await commit([createW("id-raro_" + Date.now(), good)]);
  ok("create con id invalido rechazado", r.status === 403, r.status);
  r = await req("GET", "/otra/doc");
  ok("otra coleccion denegada", r.status === 403, r.status);
  r = await commit([{ update: { name: name0.replace(COLL + "/", "otra/") + "x", fields: good }, currentDocument: { exists: false } }]);
  ok("escritura en otra coleccion denegada", r.status === 403, r.status);
  console.log("ID_PRUEBA=" + id);
  console.log(fails ? "FALLAS: " + fails : "TODO OK");
  process.exit(fails ? 1 : 0);
})();
