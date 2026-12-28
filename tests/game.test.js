const test = require("node:test"), assert = require("node:assert");
const G = require("../app/src/main/assets/game.js");
const { CATEGORIES, PAIRS } = require("../app/src/main/assets/words.js");
const team = (n) => Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "P" + i }));
const round = (n, setting = 0) => G.newRound(team(n), ["Food"], [], {}, setting);
// everyone votes for `target`; the target votes for `other`
const voteAll = (r, target, other) => {
  G.startVote(r);
  while (r.phase === "vote") { const v = r.alive[r.voter]; G.castVote(r, v === target ? other : target); }
};

test("20 categories, 30 pairs each, no word used twice", () => {
  assert.equal(CATEGORIES.length, 20);
  const seen = new Set();
  for (const c of CATEGORIES) {
    assert.equal(PAIRS[c].length, 30, c);
    for (const p of PAIRS[c]) {
      assert.equal(p.length, 2, p.join());
      for (const w of p) { assert.match(w, /^[ -~]{2,24}$/); assert(!seen.has(w.toLowerCase()), w); seen.add(w.toLowerCase()); }
    }
  }
});
test("impostor count", () => {
  assert.deepEqual([3, 5, 7, 8, 10].map((n) => G.impostorCount(n, 0)), [1, 1, 1, 2, 2]);
  assert.equal(G.impostorCount(3, 3), 1); assert.equal(G.impostorCount(5, 2), 2); assert.equal(G.impostorCount(10, 3), 3);
});
test("only impostors get the different word, for every group size", () => {
  for (let n = 3; n <= 10; n++) for (let k = 0; k < 50; k++) {
    const r = round(n), odd = r.ids.filter((id) => G.wordFor(r, id) !== r.word);
    assert.deepEqual(odd.sort(), r.impostors.slice().sort());
    assert.equal(new Set(r.impostors).size, G.impostorCount(n, 0));
  }
});
test("everybody can become impostor", () => {
  const hit = new Set(); for (let i = 0; i < 400; i++) hit.add(round(5).impostors[0]);
  assert.equal(hit.size, 5);
});
test("no pair repeats until all are used, then they come back", () => {
  const used = {}, seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(G.pickPair(["Food", "Cricket"], [], used).pair.join());
  assert.equal(seen.size, 60);
  assert(G.pickPair(["Food"], [], used).pair);
  assert.equal(Object.keys(used).length, 31); // Cricket stays used
});
test("own words can be played", () => {
  const r = G.newRound(team(3), [G.OWN], [["Ram", "Shyam"]], {}, 0);
  assert.deepEqual([r.word, r.odd].sort(), ["Ram", "Shyam"]);
});
test("caught impostor, with and without the right guess", () => {
  for (const right of [true, false]) {
    const r = round(5), imp = r.impostors[0], other = r.ids.find((i) => i !== imp);
    voteAll(r, imp, other); assert.equal(r.phase, "counted");
    G.closeVote(r); assert.equal(r.phase, "guess");
    r.guesses[imp] = right; G.finish(r);
    assert.equal(r.points[imp], right ? 1 : 0);
    r.ids.filter((i) => i !== imp).forEach((i) => assert.equal(r.points[i], 1));
  }
});
test("impostor gets away", () => {
  const r = round(4), imp = r.impostors[0], other = r.ids.find((i) => i !== imp);
  voteAll(r, other, imp); G.closeVote(r);
  assert.equal(r.phase, "result"); assert.equal(r.points[imp], 2);
  assert.equal(Object.values(r.points).reduce((a, b) => a + b), 2);
});
test("tie: new vote between tied players only, second tie means nobody is out", () => {
  const r = round(4), [a, b, c, d] = r.ids;
  const split = () => { G.startVote(r); [b, a, a, b].forEach((t) => G.castVote(r, t)); G.closeVote(r); };
  split(); assert.equal(r.phase, "tie"); assert.deepEqual(r.tied, [a, b]);
  G.startVote(r); G.castVote(r, c); assert.equal(r.voter, 0, "cannot vote for a player who is not tied");
  split(); assert.equal(r.phase, "result"); assert.equal(r.history[0].out, null); assert.equal(r.points[r.impostors[0]], 2);
});
test("two impostors need two votes", () => {
  const r = round(8), [i1, i2] = r.impostors, good = r.ids.find((i) => !r.impostors.includes(i));
  voteAll(r, i1, good); G.closeVote(r);
  assert.equal(r.phase, "out"); assert.equal(r.alive.length, 7); assert(!r.alive.includes(i1));
  G.nextClueRound(r); assert(r.alive.includes(r.starter));
  voteAll(r, i2, good); G.closeVote(r); assert.equal(r.phase, "guess");
  r.guesses = { [i1]: false, [i2]: true }; G.finish(r);
  assert.equal(r.points[good], 2); assert.equal(r.points[i1], 0); assert.equal(r.points[i2], 1);
});
test("a wrong vote can be undone", () => {
  const r = round(3); G.startVote(r); assert.equal(G.undoVote(r), false);
  G.castVote(r, r.ids[1]); assert.equal(G.undoVote(r), true); assert.deepEqual(r.votes, {}); assert.equal(r.voter, 0);
});
