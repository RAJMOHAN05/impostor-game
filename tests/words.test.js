const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const assets = path.join(__dirname, "../app/src/main/assets"), read = (f) => fs.readFileSync(path.join(assets, f), "utf8");
const PAIRS = new Function(read("words.js") + ";return PAIRS")();

test("20 categories with at least 110 pairs, and no word twice", () => {
  assert.equal(Object.keys(PAIRS).length, 20);
  const seen = new Set();
  for (const c in PAIRS) {
    assert(PAIRS[c].length >= 110, c);
    for (const p of PAIRS[c]) {
      assert.equal(p.length, 2, `${c}: ${p}`);
      for (const w of p) { assert(w.trim() && !seen.has(w.toLowerCase()), `${c}: ${w}`); seen.add(w.toLowerCase()); }
    }
  }
});
test("the game loads nothing from the internet and every file it names is there", () => {
  const html = read("index.html");
  assert(!/https?:\/\//.test(html + read("game.js") + read("world.js")));
  const files = [...html.matchAll(/(?:src="|url\()([^")]+)/g)].map((m) => m[1]);
  assert(files.length > 30);
  for (const f of files) assert(fs.existsSync(path.join(assets, f)), f);
});
