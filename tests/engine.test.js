// Test del motore: npm test
const test = require("node:test");
const assert = require("node:assert");
const E = require("../engine.js");

// Converte una FEN nello stato usato da engine.js
function fromFen(fen) {
  const [pos, turn, castle, ep, half = "0", full = "1"] = fen.split(" ");
  const b = Array(64).fill(null);
  let i = 0;
  for (const ch of pos) {
    if (ch === "/") continue;
    if (/\d/.test(ch)) {
      i += +ch;
      continue;
    }
    b[i++] = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
  }
  return {
    b,
    turn,
    cr: {
      wK: +castle.includes("K"),
      wQ: +castle.includes("Q"),
      bK: +castle.includes("k"),
      bQ: +castle.includes("q"),
    },
    ep: ep === "-" ? -1 : (8 - +ep[1]) * 8 + "abcdefgh".indexOf(ep[0]),
    half: +half,
    full: +full,
  };
}

function perft(s, d) {
  if (d === 0) return 1;
  let n = 0;
  for (const m of E.legal(s)) n += perft(E.apply(s, m), d - 1);
  return n;
}

// Valori di riferimento: https://www.chessprogramming.org/Perft_Results
const PERFT = [
  ["posizione iniziale", null, [20, 400, 8902, 197281]],
  ["Kiwipete", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -", [48, 2039, 97862]],
  ["posizione 3", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -", [14, 191, 2812, 43238]],
  ["posizione 4", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -", [6, 264, 9467]],
  ["posizione 5", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -", [44, 1486, 62379]],
];
for (const [name, fen, counts] of PERFT) {
  test(`perft: ${name}`, () => {
    const s = fen ? fromFen(fen) : E.initState();
    counts.forEach((exp, i) => assert.strictEqual(perft(s, i + 1), exp, `profondità ${i + 1}`));
  });
}

// Gioca una lista di mosse in notazione coordinata (e2e4) e restituisce stato e chiavi
function play(list) {
  let s = E.initState();
  const keys = [E.posKey(s, E.legal(s))];
  for (const u of list) {
    const from = (8 - +u[1]) * 8 + E.F.indexOf(u[0]),
      to = (8 - +u[3]) * 8 + E.F.indexOf(u[2]);
    const m = E.legal(s).find((x) => x.from === from && x.to === to);
    assert.ok(m, `mossa illegale ${u}`);
    s = E.apply(s, m);
    keys.push(E.posKey(s, E.legal(s)));
  }
  return { s, keys };
}

test("SAN: scacco matto del barbiere", () => {
  const { s } = play(["e2e4", "e7e5", "f1c4", "b8c6", "d1h5", "g8f6"]);
  const L = E.legal(s);
  const m = L.find((x) => E.F[x.to & 7] === "f" && x.to >> 3 === 1);
  assert.strictEqual(E.san(s, m, L), "Qxf7#");
});

test("Silver trova il matto in una mossa", () => {
  const { s } = play(["e2e4", "e7e5", "f1c4", "b8c6", "d1h5", "g8f6"]);
  const r = E.analyze(s, { d: 2, qs: 4, pst: true, noise: 0, ms: 5000 });
  assert.strictEqual(r[0].to, 13); // f7
  assert.ok(r[0].score > E.MATE - 10);
});

test("Silver vede la ripetizione: la mossa che ripete vale 0", () => {
  const { s, keys } = play(["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6"]);
  const cfg = { d: 3, qs: 4, pst: true, noise: 0, ms: 5000 };
  const ng1 = (r) => r.find((x) => x.from === 45 && x.to === 62);
  assert.ok(ng1(E.analyze(s, cfg, keys)).score === 0);
  assert.ok(ng1(E.analyze(s, cfg)).score !== 0);
});

test("Silver trova il matto del corridoio a profondità 1", () => {
  const s = fromFen("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1");
  const r = E.analyze(s, { d: 1, qs: 2, pst: true, noise: 0, ms: 5000 });
  assert.strictEqual(r[0].to, 3); // Rd8#
  assert.ok(r[0].score > E.MATE - 10);
});
