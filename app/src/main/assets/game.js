// Game rules only. No screen code here, so it can be tested with Node.
const MIN_PLAYERS = 3, MAX_PLAYERS = 10, OWN = "My words";

function randomInt(n) {
  const c = typeof crypto !== "undefined" ? crypto : require("crypto").webcrypto;
  const limit = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1);
  do c.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const maxImpostors = (n) => Math.max(1, Math.floor((n - 1) / 2));
// setting 0 means automatic: 1 impostor up to 7 players, 2 from 8 players.
const impostorCount = (n, setting) => Math.min(setting || (n >= 8 ? 2 : 1), maxImpostors(n));

const pairKey = (pair) => pair.join("|");
const pairsOf = (cat, own) => (cat === OWN ? own : PAIRS_BY_CATEGORY[cat]) || [];

// Picks a pair that was not played yet. Only when every pair of the chosen
// categories is used up do those pairs become available again.
function pickPair(cats, own, used) {
  const pool = [];
  for (const cat of cats) for (const pair of pairsOf(cat, own)) pool.push({ cat, pair });
  let fresh = pool.filter((p) => !used[pairKey(p.pair)]);
  if (!fresh.length) { pool.forEach((p) => delete used[pairKey(p.pair)]); fresh = pool; }
  const pick = fresh[randomInt(fresh.length)];
  used[pairKey(pick.pair)] = 1;
  return pick;
}

function newRound(players, cats, own, used, setting) {
  const ids = players.map((p) => p.id), { cat, pair } = pickPair(cats, own, used);
  const flip = randomInt(2);
  return {
    phase: "reveal", ids, alive: ids.slice(), cat,
    word: pair[flip], odd: pair[1 - flip],
    impostors: shuffled(ids).slice(0, impostorCount(ids.length, setting)),
    turn: 0, seen: false, starter: ids[randomInt(ids.length)],
    votes: {}, voter: 0, tied: null, history: [], guesses: {}, points: null
  };
}

const wordFor = (r, id) => (r.impostors.includes(id) ? r.odd : r.word);

function passPhone(r) {
  r.seen = false;
  if (r.turn < r.ids.length - 1) r.turn++; else r.phase = "clue";
}

const voteTargets = (r, voter) => (r.tied || r.alive).filter((id) => id !== voter);

function startVote(r) { r.phase = "vote"; r.votes = {}; r.voter = 0; }

function castVote(r, target) {
  const voter = r.alive[r.voter];
  if (!voteTargets(r, voter).includes(target)) return;
  r.votes[voter] = target;
  if (r.voter < r.alive.length - 1) r.voter++; else r.phase = "counted";
}
function undoVote(r) {
  if (r.phase === "counted") r.phase = "vote";
  else if (r.voter > 0) r.voter--;
  else return false;
  delete r.votes[r.alive[r.voter]];
  return true;
}

function tally(votes) {
  const n = {};
  Object.values(votes).forEach((id) => (n[id] = (n[id] || 0) + 1));
  const most = Math.max(...Object.values(n));
  return { counts: n, most, top: Object.keys(n).filter((id) => n[id] === most) };
}

// One vote per impostor. A tie gets one extra clue and one new vote between the
// tied players; if that is a tie again, nobody goes out.
function closeVote(r) {
  const { top, most } = tally(r.votes);
  if (top.length > 1 && !r.tied) {
    r.tied = r.alive.filter((id) => top.includes(id));
    r.starter = r.tied[randomInt(r.tied.length)];
    r.phase = "tie";
    return;
  }
  const out = top.length === 1 ? top[0] : null;
  r.history.push({ votes: r.votes, out, count: most });
  r.tied = null;
  if (out) r.alive = r.alive.filter((id) => id !== out);
  if (r.history.length < r.impostors.length) r.phase = "out";
  else if (caught(r).length) r.phase = "guess";
  else finish(r);
}

const caught = (r) => r.history.map((h) => h.out).filter((id) => id && r.impostors.includes(id));

function nextClueRound(r) {
  r.starter = r.alive[randomInt(r.alive.length)];
  r.phase = "clue";
}

// Points: 1 for each impostor you helped to catch, 2 for an impostor who got
// away, 1 for a caught impostor who guesses everyone's word.
function finish(r) {
  const pts = {}, got = caught(r);
  r.ids.forEach((id) => (pts[id] = 0));
  for (const h of r.history) {
    if (!h.out || !r.impostors.includes(h.out)) continue;
    for (const v in h.votes) if (h.votes[v] === h.out && !r.impostors.includes(v)) pts[v]++;
  }
  for (const id of r.impostors) pts[id] += got.includes(id) ? (r.guesses[id] ? 1 : 0) : 2;
  r.points = pts;
  r.phase = "result";
}

let PAIRS_BY_CATEGORY;
if (typeof module !== "undefined") {
  PAIRS_BY_CATEGORY = require("./words.js").PAIRS;
  module.exports = { MIN_PLAYERS, MAX_PLAYERS, OWN, impostorCount, maxImpostors, pickPair, newRound, wordFor, passPhone,
    voteTargets, startVote, castVote, undoVote, tally, closeVote, caught, nextClueRound, finish };
} else PAIRS_BY_CATEGORY = PAIRS;
