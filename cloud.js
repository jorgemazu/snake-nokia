/* Snake Nokia v1.2.0 — TOP SCORES global en Cloud Firestore (API REST, sin SDK).
   La apiKey de la config web es pública por diseño: la seguridad la dan las reglas de Firestore (firestore.rules). */
(function (root) {
  "use strict";

  var CONFIG = {
    projectId: "snake-nokia-jorge",
    apiKey: "AIzaSyB73zxEOLwF8nn3gFqpt9zMxsd3pzXnF9A"
  };
  var COLLECTIONS = { velocidad: "scores_velocidad", crecimiento: "scores_crecimiento" };
  var TOP = 10;
  var MAX_SCORE = 999999;
  var DOCS = "https://firestore.googleapis.com/v1/projects/" + CONFIG.projectId + "/databases/(default)/documents";

  function post(url, body, timeoutMs, fetchFn) {
    var f = fetchFn || (typeof fetch === "function" ? fetch : null);
    if (!f) return Promise.reject(new Error("sin fetch"));
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = null;
    if (ctl) timer = setTimeout(function () { ctl.abort(); }, timeoutMs || 4000);
    var opts = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    if (ctl) opts.signal = ctl.signal;
    return f(url + "?key=" + encodeURIComponent(CONFIG.apiKey), opts).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }, function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  function randomId() {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    var out = "";
    var i;
    for (i = 0; i < 20; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }

  /* Convierte la respuesta de runQuery en la misma forma que usa scores.js: { initials, score, t } */
  function parseRows(rows) {
    var out = [];
    if (!Array.isArray(rows)) return out;
    var i;
    for (i = 0; i < rows.length; i++) {
      var d = rows[i] && rows[i].document;
      var f = d && d.fields;
      if (!f || !f.name || !f.score) continue;
      var name = f.name.stringValue;
      var sc = parseInt(f.score.integerValue, 10);
      if (typeof name !== "string" || !/^[A-Z]{3}$/.test(name) || isNaN(sc) || sc < 1 || sc > MAX_SCORE) continue;
      var t = f.ts && f.ts.timestampValue ? Date.parse(f.ts.timestampValue) : 0;
      out.push({ initials: name, score: sc, t: isNaN(t) ? 0 : t });
    }
    return out.slice(0, TOP);
  }

  function fetchTop(mode, timeoutMs, fetchFn) {
    var coll = COLLECTIONS[mode];
    if (!coll) return Promise.reject(new Error("modo invalido"));
    return post(DOCS + ":runQuery", {
      structuredQuery: {
        from: [{ collectionId: coll }],
        orderBy: [
          { field: { fieldPath: "score" }, direction: "DESCENDING" },
          { field: { fieldPath: "ts" }, direction: "ASCENDING" }
        ],
        limit: TOP
      }
    }, timeoutMs, fetchFn).then(parseRows);
  }

  function submit(mode, initials, score, timeoutMs, fetchFn) {
    var coll = COLLECTIONS[mode];
    if (!coll) return Promise.reject(new Error("modo invalido"));
    if (typeof initials !== "string" || !/^[A-Z]{3}$/.test(initials)) return Promise.reject(new Error("iniciales invalidas"));
    if (typeof score !== "number" || !isFinite(score)) return Promise.reject(new Error("puntaje invalido"));
    score = Math.floor(score);
    if (score < 1 || score > MAX_SCORE) return Promise.reject(new Error("puntaje fuera de rango"));
    var name = "projects/" + CONFIG.projectId + "/databases/(default)/documents/" + coll + "/" + randomId();
    return post(DOCS + ":commit", {
      writes: [{
        update: { name: name, fields: { name: { stringValue: initials }, score: { integerValue: String(score) } } },
        updateTransforms: [{ fieldPath: "ts", setToServerValue: "REQUEST_TIME" }],
        currentDocument: { exists: false }
      }]
    }, timeoutMs, fetchFn).then(function () { return true; });
  }

  var SnakeCloud = {
    COLLECTIONS: COLLECTIONS,
    MAX_SCORE: MAX_SCORE,
    parseRows: parseRows,
    fetchTop: fetchTop,
    submit: submit
  };
  root.SnakeCloud = SnakeCloud;
  if (typeof module !== "undefined" && module.exports) module.exports = SnakeCloud;
})(typeof globalThis !== "undefined" ? globalThis : this);
