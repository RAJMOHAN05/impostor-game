// Game rules without any screen code, so they can be tested with node.
const Rules = {
  maxImposters: n => (n >= 9 ? 3 : n >= 6 ? 2 : 1),
  rangeText: n => (n >= 9 ? "9–20" : n >= 6 ? "6–8" : "3–5"),
  pick: (list, rnd = Math.random) => list[Math.floor(rnd() * list.length)],
  shuffle(list, rnd = Math.random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  entries: (words, cats) => cats.flatMap(c => words[c].split(";").map(e => { const [w, h] = e.split(":"); return { w, h }; })),

  /** Makes a round. mem = { games, streak: {name: times in a row}, used: [words] } and is changed. */
  round({ names, count, cats, hint, troll }, words, mem, rnd = Math.random) {
    const all = this.entries(words, cats);
    let fresh = all.filter(e => !mem.used.includes(e.w));
    if (!fresh.length) { const now = new Set(all.map(e => e.w)); mem.used = mem.used.filter(w => !now.has(w)); fresh = all; }
    const { w, h } = this.pick(fresh, rnd);
    mem.used.push(w);

    const everyone = troll && mem.games >= 4 && rnd() < 0.1;
    let imps, hints;
    if (everyone) {
      imps = names.map((_, i) => i);
      const pool = this.shuffle([...new Set(all.map(e => e.h))], rnd);
      hints = names.map((_, i) => (hint ? pool[i % pool.length] : ""));
    } else {
      count = Math.min(count, this.maxImposters(names.length));
      let can = names.map((_, i) => i).filter(i => (mem.streak[names[i]] || 0) < 2);
      if (can.length < count) { mem.streak = {}; can = names.map((_, i) => i); }
      imps = this.shuffle(can, rnd).slice(0, count).sort((a, b) => a - b);
      hints = names.map((_, i) => (hint && imps.includes(i) ? h : ""));
      mem.streak = Object.fromEntries(imps.map(i => [names[i], (mem.streak[names[i]] || 0) + 1]));
    }
    // The imposter never starts the talk in the first four games.
    const canStart = names.map((_, i) => i).filter(i => everyone || mem.games >= 4 || !imps.includes(i));
    const first = this.pick(canStart, rnd);
    mem.games++;
    return { names: [...names], word: w, imps, hints, first, everyone: !!everyone };
  },
};
if (typeof module !== "undefined") module.exports = Rules;
