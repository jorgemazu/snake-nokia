/* Snake Nokia v1.2.0 — TOP SCORES estilo arcade (3 letras + puntaje), copia local en localStorage (la tabla global está en cloud.js) */
(function (root) {
  "use strict";

  var MAX = 10;
  var PREFIX = "snake-nokia-top-";
  var LAST_KEY = "snake-nokia-last-initials";
  var MODES = ["velocidad", "crecimiento"];
  var LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  function isMode(m) { return MODES.indexOf(m) !== -1; }

  function cleanInitials(s) {
    if (typeof s !== "string") return null;
    s = s.toUpperCase();
    return /^[A-Z]{3}$/.test(s) ? s : null;
  }

  function cleanScore(n) {
    if (typeof n !== "number" || !isFinite(n)) return null;
    n = Math.floor(n);
    if (n < 0 || n > 999999999) return null;
    return n;
  }

  /* Ordena de mayor a menor; en empate queda primero el más antiguo (como en arcade). */
  function sortList(list) {
    return list
      .map(function (e, i) { return { e: e, i: i }; })
      .sort(function (a, b) {
        if (b.e.score !== a.e.score) return b.e.score - a.e.score;
        if (a.e.t !== b.e.t) return a.e.t - b.e.t;
        return a.i - b.i;
      })
      .map(function (x) { return x.e; });
  }

  /* Acepta cualquier cosa leída del storage y devuelve una lista válida (o vacía). */
  function sanitize(raw) {
    var data = raw;
    if (typeof raw === "string") {
      try { data = JSON.parse(raw); } catch (e) { return []; }
    }
    if (!Array.isArray(data)) return [];
    var out = [];
    var i;
    for (i = 0; i < data.length && out.length < 100; i++) {
      var e = data[i];
      if (!e || typeof e !== "object") continue;
      var ini = cleanInitials(e.initials);
      var sc = cleanScore(e.score);
      if (ini === null || sc === null) continue;
      var t = typeof e.t === "number" && isFinite(e.t) ? e.t : 0;
      out.push({ initials: ini, score: sc, t: t });
    }
    return sortList(out).slice(0, MAX);
  }

  function qualifies(list, score) {
    var sc = cleanScore(score);
    if (sc === null || sc <= 0) return false;
    if (list.length < MAX) return true;
    return sc > list[list.length - 1].score;
  }

  /* Inserta y devuelve { list, rank } — rank base 0, o -1 si no entró. */
  function insert(list, initials, score, t) {
    var ini = cleanInitials(initials);
    var sc = cleanScore(score);
    if (ini === null || sc === null || !qualifies(list, sc)) return { list: list.slice(), rank: -1 };
    var entry = { initials: ini, score: sc, t: typeof t === "number" ? t : Date.now() };
    var next = list.slice();
    var pos = next.length;
    var i;
    for (i = 0; i < next.length; i++) {
      if (sc > next[i].score) { pos = i; break; }
    }
    next.splice(pos, 0, entry);
    next = next.slice(0, MAX);
    return { list: next, rank: pos < MAX ? pos : -1 };
  }

  function safeStorage(storage) {
    if (storage) return storage;
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  function load(mode, storage) {
    var st = safeStorage(storage);
    if (!st || !isMode(mode)) return [];
    try { return sanitize(st.getItem(PREFIX + mode)); } catch (e) { return []; }
  }

  function save(mode, list, storage) {
    var st = safeStorage(storage);
    if (!st || !isMode(mode)) return false;
    try { st.setItem(PREFIX + mode, JSON.stringify(sanitize(list))); return true; } catch (e) { return false; }
  }

  function add(mode, initials, score, storage) {
    var res = insert(load(mode, storage), initials, score);
    if (res.rank >= 0) {
      save(mode, res.list, storage);
      setLastInitials(initials, storage);
    }
    return res;
  }

  function lastInitials(storage) {
    var st = safeStorage(storage);
    try { return (st && cleanInitials(st.getItem(LAST_KEY))) || "AAA"; } catch (e) { return "AAA"; }
  }
  function setLastInitials(ini, storage) {
    var st = safeStorage(storage);
    var c = cleanInitials(ini);
    if (!st || !c) return;
    try { st.setItem(LAST_KEY, c); } catch (e) { /* sin espacio: se ignora */ }
  }

  function cycleLetter(ch, delta) {
    var i = LETTERS.indexOf(ch);
    if (i < 0) i = 0;
    return LETTERS.charAt(((i + delta) % 26 + 26) % 26);
  }

  var SnakeScores = {
    MAX: MAX,
    PREFIX: PREFIX,
    MODES: MODES,
    sanitize: sanitize,
    qualifies: qualifies,
    insert: insert,
    load: load,
    save: save,
    add: add,
    lastInitials: lastInitials,
    cycleLetter: cycleLetter,
    cleanInitials: cleanInitials
  };

  root.SnakeScores = SnakeScores;
  if (typeof module !== "undefined" && module.exports) module.exports = SnakeScores;
})(typeof globalThis !== "undefined" ? globalThis : this);
