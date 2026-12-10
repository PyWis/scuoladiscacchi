const F = "abcdefgh";
const N_OFF = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
const K_OFF = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];
const DIAG = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ],
  ORTH = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
const on = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const opp = (c) => (c === "w" ? "b" : "w");
const sqName = (i) => F[i & 7] + (8 - (i >> 3));
function initState() {
  const b = Array(64).fill(null),
    back = "RNBQKBNR";
  for (let c = 0; c < 8; c++) {
    b[c] = "b" + back[c];
    b[8 + c] = "bP";
    b[48 + c] = "wP";
    b[56 + c] = "w" + back[c];
  }
  return { b, turn: "w", cr: { wK: 1, wQ: 1, bK: 1, bQ: 1 }, ep: -1, half: 0, full: 1 };
}
function attacked(b, sq, by) {
  const r = sq >> 3,
    c = sq & 7,
    pr = by === "w" ? r + 1 : r - 1;
  for (const dc of [-1, 1]) if (on(pr, c + dc) && b[pr * 8 + c + dc] === by + "P") return true;
  for (const [dr, dc] of N_OFF) {
    const rr = r + dr,
      cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === by + "N") return true;
  }
  for (const [dr, dc] of K_OFF) {
    const rr = r + dr,
      cc = c + dc;
    if (on(rr, cc) && b[rr * 8 + cc] === by + "K") return true;
  }
  const ray = (dirs, t) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr,
        cc = c + dc;
      while (on(rr, cc)) {
        const p = b[rr * 8 + cc];
        if (p) {
          if (p === by + t || p === by + "Q") return true;
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
    return false;
  };
  return ray(DIAG, "B") || ray(ORTH, "R");
}
function pseudo(s, from) {
  const b = s.b,
    p = b[from],
    col = p[0],
    t = p[1],
    r = from >> 3,
    c = from & 7,
    o = opp(col),
    mv = [];
  const add = (to, x) => mv.push(Object.assign({ from, to, piece: p, cap: b[to] }, x));
  if (t === "P") {
    const d = col === "w" ? -1 : 1,
      start = col === "w" ? 6 : 1,
      last = col === "w" ? 0 : 7,
      r1 = r + d;
    const pp = (to, x) => {
      if (to >> 3 === last) for (const q of "QRBN") add(to, Object.assign({ promo: q }, x));
      else add(to, x);
    };
    if (on(r1, c) && !b[r1 * 8 + c]) {
      pp(r1 * 8 + c);
      if (r === start && !b[(r + 2 * d) * 8 + c]) add((r + 2 * d) * 8 + c, { dbl: 1 });
    }
    for (const dc of [-1, 1]) {
      const cc = c + dc;
      if (!on(r1, cc)) continue;
      const to = r1 * 8 + cc;
      if (b[to] && b[to][0] === o) pp(to);
      else if (to === s.ep && !b[to]) add(to, { cap: o + "P", ep: 1 });
    }
  } else if (t === "N" || t === "K") {
    for (const [dr, dc] of t === "N" ? N_OFF : K_OFF) {
      const rr = r + dr,
        cc = c + dc;
      if (!on(rr, cc)) continue;
      const to = rr * 8 + cc;
      if (!b[to] || b[to][0] === o) add(to);
    }
    if (t === "K" && from === (col === "w" ? 60 : 4) && !attacked(b, from, o)) {
      if (
        s.cr[col + "K"] &&
        !b[from + 1] &&
        !b[from + 2] &&
        b[from + 3] === col + "R" &&
        !attacked(b, from + 1, o) &&
        !attacked(b, from + 2, o)
      )
        add(from + 2, { castle: "K" });
      if (
        s.cr[col + "Q"] &&
        !b[from - 1] &&
        !b[from - 2] &&
        !b[from - 3] &&
        b[from - 4] === col + "R" &&
        !attacked(b, from - 1, o) &&
        !attacked(b, from - 2, o)
      )
        add(from - 2, { castle: "Q" });
    }
  } else {
    const dirs = t === "B" ? DIAG : t === "R" ? ORTH : DIAG.concat(ORTH);
    for (const [dr, dc] of dirs) {
      let rr = r + dr,
        cc = c + dc;
      while (on(rr, cc)) {
        const to = rr * 8 + cc;
        if (b[to]) {
          if (b[to][0] === o) add(to);
          break;
        }
        add(to);
        rr += dr;
        cc += dc;
      }
    }
  }
  return mv;
}
function apply(s, m) {
  const b = s.b.slice(),
    col = s.turn;
  b[m.to] = m.promo ? col + m.promo : m.piece;
  b[m.from] = null;
  if (m.ep) b[m.to + (col === "w" ? 8 : -8)] = null;
  if (m.castle === "K") {
    b[m.from + 1] = b[m.from + 3];
    b[m.from + 3] = null;
  }
  if (m.castle === "Q") {
    b[m.from - 1] = b[m.from - 4];
    b[m.from - 4] = null;
  }
  const cr = Object.assign({}, s.cr);
  if (m.piece[1] === "K") {
    cr[col + "K"] = 0;
    cr[col + "Q"] = 0;
  }
  for (const q of [m.from, m.to]) {
    if (q === 63) cr.wK = 0;
    if (q === 56) cr.wQ = 0;
    if (q === 7) cr.bK = 0;
    if (q === 0) cr.bQ = 0;
  }
  return {
    b,
    turn: opp(col),
    cr,
    ep: m.dbl ? (m.from + m.to) / 2 : -1,
    half: m.piece[1] === "P" || m.cap ? 0 : s.half + 1,
    full: s.full + (col === "b" ? 1 : 0),
  };
}
const kingSq = (b, c) => b.indexOf(c + "K");
const inCheck = (s) => attacked(s.b, kingSq(s.b, s.turn), opp(s.turn));
function legal(s) {
  const out = [];
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (p && p[0] === s.turn)
      for (const m of pseudo(s, i)) {
        const n = apply(s, m);
        if (!attacked(n.b, kingSq(n.b, s.turn), n.turn)) out.push(m);
      }
  }
  return out;
}
function san(s, m, L) {
  let x;
  if (m.castle) x = m.castle === "K" ? "O-O" : "O-O-O";
  else {
    const t = m.piece[1];
    if (t === "P") {
      x = (m.cap ? F[m.from & 7] + "x" : "") + sqName(m.to) + (m.promo ? "=" + m.promo : "");
    } else {
      x = t;
      const ot = L.filter((o) => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      if (ot.length) {
        const sf = ot.some((o) => (o.from & 7) === (m.from & 7)),
          sr = ot.some((o) => o.from >> 3 === m.from >> 3);
        x += !sf ? F[m.from & 7] : !sr ? String(8 - (m.from >> 3)) : sqName(m.from);
      }
      x += (m.cap ? "x" : "") + sqName(m.to);
    }
  }
  const n = apply(s, m);
  if (inCheck(n)) x += legal(n).length ? "+" : "#";
  return x;
}
function insufficient(b) {
  const ps = [];
  b.forEach((p, i) => {
    if (p && p[1] !== "K") ps.push([p[1], ((i >> 3) + (i & 7)) & 1]);
  });
  if (!ps.length) return true;
  if (ps.length === 1 && (ps[0][0] === "N" || ps[0][0] === "B")) return true;
  return ps.every((p) => p[0] === "B") && ps.every((p) => p[1] === ps[0][1]);
}
function cannotMate(b, col) {
  const ps = b.filter((p) => p && p[0] === col && p[1] !== "K");
  return !ps.length || (ps.length === 1 && (ps[0][1] === "N" || ps[0][1] === "B"));
}
// repKey: pezzi, tratto e arrocchi; posKey aggiunge dopo '|' la casa en passant quando la presa è giocabile
const repKey = (s) => s.b.map((p) => p || "-").join("") + s.turn + s.cr.wK + s.cr.wQ + s.cr.bK + s.cr.bQ;
const posKey = (s, L) => repKey(s) + "|" + (L.some((m) => m.ep) ? s.ep : "");

// ===== Motore Silver: alpha-beta con quiescenza, scrive un punteggio per ogni mossa alla radice =====
const MATE = 30000,
  INF = 1e9,
  MARGIN = 350;
const PVAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const PST = {
  P: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25,
    10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0,
    0, 0, 0, 0, 0,
  ],
  N: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20,
    0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  B: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5,
    5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0,
    0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  R: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  Q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5,
    5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10,
    -10, -5, -5, -10, -10, -20,
  ],
  K: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50,
    -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20,
    -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
  KE: [
    -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10,
    -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20,
    -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50,
  ],
};
let CFG = null,
  NODES = 0,
  DEADLINE = 0,
  KILL = [],
  PATH = [];
const STOP = { stop: 1 };
function evaluate(s, pst) {
  let np = 0,
    sc = 0,
    bw = 0,
    bb = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (p && p[1] !== "K" && p[1] !== "P") np += PVAL[p[1]];
  }
  const end = np <= 2600;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!p) continue;
    const w = p[0] === "w",
      t = p[1];
    let v = PVAL[t];
    if (pst) v += (t === "K" ? (end ? PST.KE : PST.K) : PST[t])[w ? i : i ^ 56];
    if (t === "B") {
      if (w) bw++;
      else bb++;
    }
    sc += w ? v : -v;
  }
  if (pst) {
    if (bw > 1) sc += 30;
    if (bb > 1) sc -= 30;
  }
  return s.turn === "w" ? sc : -sc;
}
function genPseudo(s) {
  const out = [];
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (p && p[0] === s.turn) {
      const ms = pseudo(s, i);
      for (let k = 0; k < ms.length; k++) out.push(ms[k]);
    }
  }
  return out;
}
function order(ms, ply) {
  const k = ply >= 0 ? KILL[ply] : null;
  for (const m of ms) {
    m.o = m.cap
      ? 10000 + 10 * PVAL[m.cap[1]] - PVAL[m.piece[1]] / 10
      : m.promo
        ? 9000 + PVAL[m.promo]
        : k && k.from === m.from && k.to === m.to
          ? 5000
          : 0;
  }
  return ms.sort((a, b) => b.o - a.o);
}
// Quiescenza: solo catture e promozioni a donna; sotto scacco si cercano tutte le parate (e si riconosce il matto)
function qs(s, a, b, qd, ply) {
  NODES++;
  const chk = inCheck(s);
  let best = -INF;
  if (!chk) {
    const sp = evaluate(s, CFG.pst);
    if (sp >= b || qd <= 0) return sp;
    if (sp > a) a = sp;
    best = sp;
  }
  const all = genPseudo(s),
    ms = order(chk ? all : all.filter((m) => m.cap || m.promo === "Q"), -1);
  let cnt = 0;
  for (const m of ms) {
    const n = apply(s, m);
    if (attacked(n.b, kingSq(n.b, s.turn), n.turn)) continue;
    cnt++;
    if (chk && qd <= 0) break;
    const v = -qs(n, -b, -a, qd - 1, ply + 1);
    if (v >= b) return v;
    if (v > best) best = v;
    if (v > a) a = v;
  }
  if (chk) {
    if (!cnt) return -MATE + ply;
    if (qd <= 0) return evaluate(s, CFG.pst);
  }
  return best;
}
// La posizione è già comparsa (nella partita o nella variante) dopo l'ultima mossa irreversibile?
function repeated(s) {
  const k = repKey(s);
  for (let i = PATH.length - 2, n = 0; i >= 0 && n < s.half; i--, n++) if (PATH[i] === k) return true;
  return false;
}
function ab(s, d, a, b, ply) {
  if ((++NODES & 2047) === 0 && Date.now() > DEADLINE) throw STOP;
  PATH.push(repKey(s));
  try {
    if (repeated(s)) return 0;
    const chk = inCheck(s);
    if (chk && ply < CFG.d * 2 + 2) d++;
    if (d <= 0) return qs(s, a, b, CFG.qs, ply);
    if (s.half >= 100) return 0;
    let best = -INF,
      cnt = 0;
    for (const m of order(genPseudo(s), ply)) {
      const n = apply(s, m);
      if (attacked(n.b, kingSq(n.b, s.turn), n.turn)) continue;
      cnt++;
      const v = -ab(n, d - 1, -b, -a, ply + 1);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) {
        if (!m.cap) KILL[ply] = m;
        break;
      }
    }
    if (!cnt) return chk ? -MATE + ply : 0;
    return best;
  } finally {
    PATH.pop();
  }
}
// cfg: {d: profondità, qs: profondità quiescenza, pst: tabelle posizionali, noise: rumore in centesimi, ms: tempo massimo}
// keys: posKey delle posizioni della partita fino a s compresa (servono a riconoscere le ripetizioni)
function analyze(s, cfg, keys) {
  CFG = cfg;
  KILL = [];
  NODES = 0;
  DEADLINE = Date.now() + (cfg.ms || 5000);
  PATH = (keys && keys.length ? keys : [posKey(s, [])]).map((k) => k.split("|")[0]);
  const root = legal(s).map((m) => ({ m, score: 0, exact: true }));
  if (!root.length) return [];
  let done = null,
    dd = 0;
  for (let d = 1; d <= cfg.d; d++) {
    try {
      let best = -INF;
      for (const r of root) {
        const alpha = best === -INF ? -INF : best - MARGIN;
        const v = -ab(apply(s, r.m), d - 1, -INF, -alpha, 1);
        r.score = v;
        r.exact = v > alpha;
        if (v > best) best = v;
      }
      root.sort((x, y) => y.score - x.score);
      done = root.map((r) => Object.assign({}, r));
      dd = d;
    } catch (e) {
      if (e !== STOP) throw e;
      break;
    }
  }
  if (!done) done = root;
  // servono almeno 3 punteggi esatti: ricalcola a finestra piena le mosse scartate migliori
  if (dd && done.filter((r) => r.exact).length < 3) {
    DEADLINE = Math.max(DEADLINE, Date.now() + 1500);
    try {
      for (const r of done.filter((r) => !r.exact).slice(0, 6)) {
        r.score = -ab(apply(s, r.m), dd - 1, -INF, INF, 1);
        r.exact = true;
      }
    } catch (e) {
      if (e !== STOP) throw e;
    }
  }
  if (cfg.noise)
    for (const r of done)
      if (r.exact && Math.abs(r.score) < MATE - 500)
        r.score += Math.round((Math.random() * 2 - 1) * cfg.noise);
  done.sort((x, y) => y.exact - x.exact || y.score - x.score);
  return done.map((r) => ({
    from: r.m.from,
    to: r.m.to,
    promo: r.m.promo || "",
    score: r.score,
    exact: r.exact,
  }));
}
if (typeof module !== "undefined")
  module.exports = {
    F,
    initState,
    legal,
    apply,
    san,
    inCheck,
    kingSq,
    insufficient,
    cannotMate,
    posKey,
    repKey,
    analyze,
    MATE,
  };
