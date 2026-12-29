const test = require("node:test"), assert = require("node:assert");
const A = "../kaun/src/main/assets/";
const WORDS = require(A + "words.js"), Rules = require(A + "rules.js"), { TEXT, CATS, FREE } = require(A + "text.js");
const names = n => Array.from({ length: n }, (_, i) => "P" + i);
const mem = () => ({ games: 0, streak: {}, used: [] });
const opt = (n, o = {}) => ({ names: names(n), count: 1, cats: FREE, hint: true, troll: false, ...o });

test("every category has words, and every word has a different hint", () => {
  assert.deepEqual(Object.keys(WORDS).sort(), CATS.map(c => c[0]).sort());
  let n = 0;
  for (const c in WORDS) {
    const seen = new Set();
    for (const e of WORDS[c].split(";")) {
      const p = e.split(":"); n++;
      assert.equal(p.length, 2, e); assert.ok(p[0].trim() && p[1].trim(), e);
      assert.notEqual(p[0].toLowerCase(), p[1].toLowerCase(), e);
      assert.ok(!seen.has(p[0]), "twice in " + c + ": " + p[0]); seen.add(p[0]);
    }
  }
  assert.ok(n >= 3000, String(n));
});
test("every text is in both languages", () => { for (const k in TEXT) assert.ok(TEXT[k].length === 2 && TEXT[k][0] && TEXT[k][1], k); });
test("imposter limits", () => assert.deepEqual([3, 5, 6, 8, 9, 20].map(Rules.maxImposters), [1, 1, 2, 2, 3, 3]));
test("rounds follow the rules", () => {
  for (const [n, count] of [[3, 1], [7, 2], [20, 3]]) {
    const m = mem(); let last = [];
    for (let g = 0; g < 600; g++) {
      const r = Rules.round(opt(n, { count }), WORDS, m);
      assert.equal(r.imps.length, count);
      if (g < 4) assert.ok(!r.imps.includes(r.first));
      r.names.forEach((_, i) => assert.equal(!!r.hints[i], r.imps.includes(i)));
      // Nobody is the imposter three times in a row, unless too few others are left.
      if (n > 2 * count) for (const i of r.imps) assert.ok(!(last.length === 2 && last.every(x => x.includes(i))), "three in a row");
      last = [...last.slice(-1), r.imps];
    }
  }
});
test("words do not repeat until the category is finished", () => {
  const m = mem(), n = WORDS.heroes.split(";").length, seen = new Set();
  for (let i = 0; i < n; i++) seen.add(Rules.round(opt(3, { cats: ["heroes"] }), WORDS, m).word);
  assert.equal(seen.size, n);
  assert.ok(Rules.round(opt(3, { cats: ["heroes"] }), WORDS, m).word);
});
test("troll mode: never in the first four games, later about 10%", () => {
  const m = mem(); let all = 0;
  for (let g = 0; g < 4000; g++) {
    const r = Rules.round(opt(5, { troll: true }), WORDS, m);
    if (r.everyone) { assert.ok(g >= 4); all++; assert.equal(new Set(r.hints).size, 5); }
  }
  assert.ok(all > 300 && all < 500, String(all));
});
test("a game code survives a chat message and hides the word", () => {
  const r = { ...Rules.round(opt(3, { names: ["राज", "O'Neil", "P3"] }), WORDS, mem()), minutes: 3 };
  for (let s = 0; s < 256; s++) {
    const code = Rules.encode(r, s);
    assert.ok(!code.includes(r.word));
    assert.deepEqual(Rules.decode("Hi! " + code + "\nbye"), r);
  }
  assert.equal(Rules.decode("KI1.abcd"), null); assert.equal(Rules.decode("hello"), null);
});
