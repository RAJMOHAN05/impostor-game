// Screens. State lives in S and is saved on the phone after every change.
const SAVE = "impostor-v1";
const uid = () => "p" + Date.now().toString(36) + randomInt(1e6).toString(36);
const fresh = () => ({
  players: [1, 2, 3, 4].map((n) => ({ id: "p" + n, name: "Player " + n, score: 0 })),
  cats: ["Food"], impostors: 0, timer: 120, own: [], used: {}, round: null, talkEnd: 0
});
let S = load(), page = "home", back = [], modal = null, torch = false, lockTap = 0, peek = null, shown = false, tick = null;

function load() {
  try {
    const s = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE)) || {});
    s.cats = s.cats.filter((c) => CATEGORIES.includes(c) || (c === OWN && s.own.length));
    if (!s.cats.length) s.cats = ["Food"];
    return s;
  } catch (e) { return fresh(); }
}
function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* storage full: keep playing */ } }

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const nameOf = (id) => (S.players.find((p) => p.id === id) || { name: "?" }).name;
const N = (id) => esc(nameOf(id));
const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
const joinNames = (ids) => ids.map(N).join(" and ");
const allCats = () => CATEGORIES.concat(S.own.length ? [OWN] : []);

// ---------- drawings ----------
const LOOKS = [[20, 8, 2], [17, -9, 0], [20, 0, -7], [13, 9, -4], [20, -6, 6], [18, 7, -6], [15, 0, 3], [20, -8, -4], [17, 5, 5], [12, -6, 0]];
function eyes(i, w, pupil = "#031F1A", white = "#F8F6EB") {
  const [ry, dx, dy] = i === "up" ? [20, 0, -8] : i === "down" ? [20, 0, 5] : LOOKS[i % LOOKS.length];
  const eye = (x) => `<ellipse cx="${x}" cy="25" rx="21" ry="${ry}" fill="${white}"/><circle cx="${x + dx}" cy="${25 + dy}" r="9" fill="${pupil}"/>`;
  return `<svg aria-hidden="true" width="${w}" height="${w / 2}" viewBox="0 0 100 50" style="flex:none">${eye(26)}${eye(74)}</svg>`;
}
const eyesOf = (id, w) => eyes(Math.max(0, S.players.findIndex((p) => p.id === id)), w);

const DEFS = `<defs><radialGradient id="spot"><stop offset="0" stop-color="#FBEFD3"/><stop offset=".6" stop-color="#FBEFD3"/><stop offset="1" stop-color="#E8D0A0"/></radialGradient><radialGradient id="halo"><stop offset=".7" stop-color="#E8D0A0" stop-opacity=".38"/><stop offset="1" stop-color="#E8D0A0" stop-opacity="0"/></radialGradient><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FBEFD3" stop-opacity=".75"/><stop offset="1" stop-color="#E8D0A0" stop-opacity=".28"/></linearGradient><linearGradient id="metal"><stop offset="0" stop-color="#B5935A"/><stop offset=".35" stop-color="#FBEFD3"/><stop offset=".6" stop-color="#E8D0A0"/><stop offset="1" stop-color="#B5935A"/></linearGradient><linearGradient id="tube"><stop offset="0" stop-color="#031F1A"/><stop offset=".35" stop-color="#4B8F80"/><stop offset="1" stop-color="#031F1A"/></linearGradient></defs>`;
function torchArt(on) {
  const light = on
    ? `<g class="glow"><circle cx="195" cy="345" r="232" fill="url(#halo)"/><path d="M147 600L45 400h300L243 600z" fill="url(#beam)"/><circle cx="195" cy="345" r="164" fill="url(#spot)"/></g>`
    : `<circle cx="195" cy="345" r="163" fill="#031F1A" stroke="#B5935A" stroke-width="2"/>`;
  return `<svg class="torch" aria-hidden="true" width="390" height="600" viewBox="0 123 390 600">${DEFS}${light}<path d="M147 600h96l-16 42h-64z" fill="url(#metal)"/><path d="M163 642h64v74a12 12 0 0 1-12 12h-40a12 12 0 0 1-12-12z" fill="url(#tube)"/><path d="M163 648h64v5h-64zM163 700h64v5h-64z" fill="url(#metal)"/><rect x="186" y="664" width="18" height="24" rx="9" fill="#E8D0A0"/></svg>`;
}
const GEAR = `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>`;

// Largest size at which the text fits the box, long words included.
const ruler = document.createElement("canvas").getContext("2d");
function fit(text, width, max, lines) {
  for (let size = max; size > 14; size -= 2) {
    ruler.font = size + 'px "Lilita One"';
    let n = 1, x = 0, ok = true;
    for (const w of text.split(" ")) {
      const len = ruler.measureText(w).width, gap = x ? size * .25 : 0;
      if (len > width) { ok = false; break; }
      if (x + gap + len > width) { n++; x = len; } else x += gap + len;
    }
    if (ok && n <= lines) return size;
  }
  return 14;
}

// ---------- building blocks ----------
const btn = (cls, act, label, arg = "", extra = "") => `<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}" ${extra}>${label}</button>`;
const main = (act, label, extra) => btn("main", act, label, "", extra);
const chip = (act, arg, on, label = esc(arg), cls = "") => btn("chip " + cls, act, label, arg, `aria-pressed="${on}"`);
const view = (body, foot = "", cls = "", bodyCls = "") => `<div class="screen ${cls}"><div class="body ${bodyCls}">${body}</div>${foot && `<div class="foot">${foot}</div>`}</div>`;
const wordsPanel = (r) => {
  const label = r.impostors.length === 1 ? N(r.impostors[0]) + "’s word" : "Impostors’ word";
  const b = (w, c) => `<b style="font-size:${fit(w, 130, 32, 3)}px;${c}">${esc(w)}</b>`;
  return `<div class="panel words"><div><small>Everyone’s word</small>${b(r.word, "")}</div><div><small>${label}</small>${b(r.odd, "color:var(--coral)")}</div></div>`;
};

// ---------- screens outside a round ----------
const QUICK = ["Food", "Bollywood", "Cricket", "Exams"];
const pages = {
  home() {
    const n = S.players.length, imp = impostorCount(n, S.impostors), all = S.cats.length === allCats().length;
    const quick = S.cats.length === 1 && QUICK.includes(S.cats[0]);
    const more = all || quick ? "See all " + allCats().length : S.cats.length === 1 ? esc(S.cats[0]) : S.cats.length + " picked";
    return view(
      `<div class="row" style="align-items:flex-start"><h1 style="font-size:42px;font-size:min(46px,11.6vw);line-height:1.02;white-space:nowrap">One of you is<br>the impostor</h1>${btn("icon", "open", GEAR, "settings", 'aria-label="Settings"')}</div>
      <div class="row" style="margin-top:12px"><h2>${n < MIN_PLAYERS ? "Add at least 3 players" : plural(n, "player") + ", " + plural(imp, "impostor")}</h2>${btn("link", "open", "How to play", "how")}</div>
      <div class="team ${n > 6 ? "many four" : ""}">${S.players.map((p, i) => btn("card", "edit", eyes(i, n > 6 ? 50 : 72) + `<span>${esc(p.name)}</span>`, p.id, `aria-label="Edit ${esc(p.name)}"`)).join("")}
      ${n < MAX_PLAYERS ? btn("card add", "edit", "Add<br>player") : ""}</div>
      <h2 style="margin:22px 0 10px">Pick a category</h2>
      <div class="chips">${QUICK.map((c) => chip("onlyCat", c, S.cats.length === 1 && S.cats[0] === c)).join("")}${chip("mixAll", "", all, "Mix all")}${chip("open", "cats", !all && !quick, more, "dash")}</div>`,
      main("start", "Lights off, start game", n < MIN_PLAYERS ? "disabled" : ""));
  },
  cats() {
    const list = allCats(), all = S.cats.length === list.length;
    return view(
      `<h1 style="font-size:38px">Pick categories</h1><p class="sub" style="margin:4px 0 14px">Choose one or as many as you like</p>
      ${btn("chip dash wide", "mixAll", "Mix all " + list.length, "", `aria-pressed="${all}" style="margin-bottom:9px"`)}
      <div class="grid2">${list.map((c) => chip("cat", c, S.cats.includes(c), esc(c))).join("")}</div>
      ${btn("link", "open", S.own.length ? "Edit my words" : "Add your own words", "own", 'style="margin-top:8px"')}`,
      main("start", all ? "Play with all " + list.length : "Play with " + plural(S.cats.length, "category", "categories"), S.players.length < MIN_PLAYERS ? "disabled" : ""));
  },
  settings() {
    const n = S.players.length, opts = [[0, "Auto"], [1, "1"], [2, "2"], [3, "3"]].filter(([v]) => v <= maxImpostors(n));
    const cur = S.impostors ? impostorCount(n, S.impostors) : 0;
    return view(
      `<h1>Settings</h1>
      <h2 style="margin-top:22px">Impostors</h2><div class="seg">${opts.map(([v, l]) => chip("impostors", v, cur === v, l)).join("")}</div>
      <h2>Talk time</h2><div class="seg">${[[60, "1 min"], [120, "2 min"], [180, "3 min"], [0, "Off"]].map(([v, l]) => chip("timer", v, S.timer === v, l)).join("")}</div>
      <ul class="list"><li>${btn("link", "open", "My own words", "own")}</li><li>${btn("link", "open", "Scoreboard", "scores")}</li><li>${btn("link", "open", "How to play", "how")}</li></ul>`,
      main("back", "Done"));
  },
  how() {
    return view(
      `<h1>How to play</h1><ol class="steps">
      <li>Pass the phone around. Each player looks at their secret word alone.</li>
      <li>Everyone gets the same word, but the impostor gets a different one. Nobody is told who the impostor is. It could be you!</li>
      <li>Take turns to give one short clue about your word. Go around twice. Do not say the word.</li>
      <li>Talk about it. Whose clue sounded a little off?</li>
      <li>Count to three and point at someone. Then enter the votes in the app.</li>
      <li>A caught impostor gets one last chance: guess everyone’s word.</li></ol>
      <h2>Points</h2><p style="font-size:18px;line-height:1.5;font-weight:600;margin-top:4px">Vote out an impostor: 1 point<br>Impostor who gets away: 2 points<br>Caught impostor who guesses the word: 1 point</p>`,
      main("back", "Got it"));
  },
  scores() {
    const list = S.players.slice().sort((a, b) => b.score - a.score), any = list.some((p) => p.score);
    return view(
      `<h1>Scoreboard</h1><ul class="list" style="margin-top:14px">${list.map((p) => `<li>${eyesOf(p.id, 54)}<span>${esc(p.name)}</span><span class="display" style="font-size:28px;color:var(--champagne)">${p.score}</span></li>`).join("")}</ul>`,
      main("back", "Done") + (any ? btn("quiet", "askReset", "Set all scores to 0") : ""));
  },
  own() {
    return view(
      `<h1>My own words</h1><p class="sub" style="margin:4px 0 14px">Add two words that are close, like Samosa and Kachori. Play them from the category “My words”.</p>
      <form data-form="own" style="display:flex;flex-direction:column;gap:10px"><input name="a" maxlength="24" placeholder="First word" aria-label="First word" autocomplete="off"><input name="b" maxlength="24" placeholder="Second word" aria-label="Second word" autocomplete="off"><p class="err" role="alert"></p><button class="chip dash" type="submit">Add this pair</button></form>
      <ul class="list" style="margin-top:12px">${S.own.map((p, i) => `<li><span>${esc(p[0])} / ${esc(p[1])}</span>${btn("quiet", "delOwn", "Delete", i, `aria-label="Delete ${esc(p[0])} and ${esc(p[1])}"`)}</li>`).join("")}</ul>`,
      main("back", "Done"));
  }
};

// ---------- screens inside a round ----------
function torchScreen(id, hint, foot) {
  const word = wordFor(S.round, id);
  const inside = torch
    ? `<span class="in glow"><span class="word" style="font-size:${fit(word, 280, 76, 3)}px">${esc(word)}</span><span style="font-size:21px;font-weight:800">Tap to turn the torch off</span></span>`
    : `<span class="in" style="color:#fff">${eyes("down", 130)}<span style="font-size:21px;font-weight:800">Tap to turn the torch on</span></span>`;
  return `<div class="screen dark"><div class="body" style="display:flex;flex-direction:column;overflow:hidden;padding-bottom:0">
    <h1 style="text-align:center;font-size:${fit("For " + nameOf(id) + " only", 320, 40, 2)}px">For ${N(id)} only</h1><p class="sub" style="text-align:center;margin-top:6px">${hint}</p>
    <div class="stage"><div data-stage>${torchArt(torch)}${btn("lens", "torch", inside)}</div></div></div><div class="foot">${foot}</div></div>`;
}
const phases = {
  reveal(r) {
    const last = r.turn === r.ids.length - 1;
    return torchScreen(r.ids[r.turn], "Everyone else, close your eyes",
      main("pass", last ? "Everyone has seen it" : "Pass the phone to " + N(r.ids[r.turn + 1]), r.seen ? "" : "disabled"));
  },
  clue(r) {
    return view(
      `${eyesOf(r.starter, 170)}<h1 style="font-size:${fit(nameOf(r.starter) + " starts", 320, 50, 2)}px;margin-top:18px">${N(r.starter)} starts</h1>
      <p class="sub" style="margin-top:10px;max-width:300px">Give one short clue about your word. Then go around the circle, twice.</p><p class="sub" style="margin-top:14px;color:var(--champagne)">Do not say the word!</p>`,
      main("talk", S.timer ? "Clues done, start talking" : "Clues done, vote now") + btn("quiet", "open", "Forgot your word?", "forgot"), "", "center");
  },
  talk() {
    return view(
      `<svg aria-hidden="true" width="280" height="280" viewBox="0 0 280 280" style="max-width:72vw;height:auto"><circle cx="140" cy="140" r="124" fill="#031F1A" stroke="#0F4C41" stroke-width="14"/><circle id="ring" cx="140" cy="140" r="124" fill="none" stroke="#E8D0A0" stroke-width="14" stroke-linecap="round" stroke-dasharray="779" transform="rotate(-90 140 140)"/><text id="clock" x="140" y="166" text-anchor="middle" font-family="Lilita One" font-size="76" fill="#FBEFD3"></text></svg>
      <h1 id="talkTitle" style="margin-top:22px;font-size:36px"></h1><p class="sub" style="margin-top:8px;max-width:300px">Whose clue sounded a little off?</p>`,
      main("vote", "Vote now"), "dark", "center");
  },
  tie(r) {
    return view(
      `<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${r.tied.map((id) => eyesOf(id, 84)).join("")}</div><h1 style="margin-top:20px">It is a tie!</h1>
      <p class="sub" style="margin-top:10px;max-width:310px">${joinNames(r.tied)} each give one more clue. ${N(r.starter)} starts. Then vote again, only between them.</p>`,
      main("vote", "Vote again"), "", "center");
  },
  vote(r) {
    const v = r.alive[r.voter], targets = voteTargets(r, v);
    return view(
      `<h2>Vote ${r.voter + 1} of ${r.alive.length}</h2><h1 style="margin:4px 0 6px;font-size:36px">Who did ${N(v)} point at?</h1>
      <p class="sub" style="margin-bottom:16px">${r.voter ? "Tap one name" : "Count to three and all point together first. Then tap the names here."}</p>
      <div class="team ${targets.length > 6 ? "many" : ""}">${targets.map((id) => btn("card", "cast", eyesOf(id, 64) + `<span>${N(id)}</span>`, id)).join("")}</div>`,
      r.voter ? btn("quiet", "undo", "Go back one vote") : "");
  },
  counted() {
    return view(`${eyes("up", 170)}<h1 style="margin-top:20px">All votes are in</h1><p class="sub" style="margin-top:8px">Ready to see who got caught?</p>`,
      main("reveal", "Shine the torch") + btn("quiet", "undo", "Change the last vote"), "dark", "center");
  },
  out(r) {
    const h = r.history[r.history.length - 1], hit = h.out && r.impostors.includes(h.out), left = r.impostors.length - r.history.length;
    return view(
      `${h.out ? eyes("down", 170, hit ? "#A3371F" : "#031F1A") : eyes("up", 170)}<h1 style="margin-top:18px">${!h.out ? "Tie again. Nobody is out" : hit ? N(h.out) + " is an impostor!" : N(h.out) + " is not an impostor"}</h1>
      <p class="sub" style="margin-top:10px;max-width:310px">${h.out ? N(h.out) + " is out: no more clues or votes this round. " : ""}Keep your words secret. There ${left === 1 ? "is 1 vote" : `are ${left} votes`} left.</p>`,
      main("nextClue", "Next clue round"), "dark", "center");
  },
  guess(r) {
    const got = caught(r);
    if (!shown) return view(
      `${eyes("down", 170, "#A3371F")}<h1 style="margin-top:18px">${got.length === 1 ? N(got[0]) + " is caught!" : joinNames(got) + " are caught!"}</h1>
      <p class="sub" style="margin-top:10px;max-width:310px">One last chance. ${joinNames(got)}, say out loud what you think everyone’s word is.</p>`,
      main("showWords", "Show the words"), "dark", "center");
    return view(
      `${wordsPanel(r)}${got.map((id) => `<h1 style="font-size:30px;margin-top:28px">Did ${N(id)} say ${esc(r.word)}?</h1><div class="seg" style="width:100%;margin-bottom:0">${chip("guess", id + ":1", r.guesses[id] === true, "Yes, 1 point")}${chip("guess", id + ":0", r.guesses[id] === false, "No")}</div>`).join("")}`,
      main("finish", "See the result", got.every((id) => id in r.guesses) ? "" : "disabled"), "dark", "center");
  },
  result(r) {
    const got = caught(r), who = r.impostors, names = who.map(nameOf).join(" & ");
    const line = who.length > 1 ? `${got.length} of ${who.length} caught` : got.length ? "Caught with " + plural(r.history[0].count, "vote") : "Got away! " + (r.history[0].out ? N(r.history[0].out) + " was voted out" : "Nobody was voted out");
    const votes = (id) => r.history.filter((h) => h.votes[id]).map((h) => `<span style="color:var(--${who.includes(h.votes[id]) ? "champagne" : "mist"})">${N(h.votes[id])}</span>`).join("");
    return view(
      `<svg class="fall" aria-hidden="true" width="390" height="400" viewBox="0 0 390 400"><defs><linearGradient id="fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8D0A0" stop-opacity=".35"/><stop offset=".55" stop-color="#E8D0A0"/><stop offset="1" stop-color="#FBEFD3"/></linearGradient></defs><path d="M150 0h90l140 330a185 34 0 0 1-370 0z" fill="url(#fall)"/></svg>
      <div class="lit" style="margin-top:-28px;padding-top:30px">${eyes("down", 170, "#A3371F", "#FFFFFF")}<h1 style="margin-top:10px;font-size:${fit(names, 260, 54, 2)}px">${esc(names)}</h1><p>${who.length > 1 ? "were the impostors!" : "was the impostor!"}</p></div>
      <p class="sub" style="text-align:center;margin:42px 0 12px;position:relative;color:var(--light)">${line}</p>${wordsPanel(r)}
      <h2 style="margin:22px 0 12px">Who voted for whom</h2><div class="five">${r.ids.map((id) => `<div>${eyes("up", 54)}<span>${N(id)}</span>${votes(id)}</div>`).join("")}</div>
      <h2 style="margin:22px 0 4px">Points this round</h2><ul class="list">${r.ids.slice().sort((a, b) => r.points[b] - r.points[a]).map((id) => `<li><span>${N(id)}</span><span style="color:var(--champagne)">+${r.points[id]}</span></li>`).join("")}</ul>`,
      main("again", "Play again") + btn("quiet", "open", "Scoreboard", "scores"), "dark");
  }
};
pages.forgot = () => view(
  `<h1 style="font-size:38px">Who forgot?</h1><p class="sub" style="margin:4px 0 16px">Take the phone and tap your own name</p>
  <div class="team ${S.round.alive.length > 6 ? "many" : ""}">${S.round.alive.map((id) => btn("card", "peek", eyesOf(id, 64) + `<span>${N(id)}</span>`, id)).join("")}</div>`, main("back", "Back to the game"));
pages.peek = () => torchScreen(peek, "Everyone else, look away", main("peekDone", "Done"));

function modalView() {
  if (!modal) return "";
  let inner;
  if (modal.type === "player") {
    const p = S.players.find((x) => x.id === modal.id);
    inner = `<h1>${p ? "Change player" : "Add player"}</h1><form data-form="player" style="display:flex;flex-direction:column;gap:10px"><input name="name" maxlength="12" value="${p ? esc(p.name) : ""}" placeholder="Name" aria-label="Name" autocomplete="off" autocapitalize="words" enterkeyhint="done"><p class="err" role="alert"></p><button class="main" type="submit">${p ? "Save" : "Add"}</button></form>${p ? btn("quiet", "removePlayer", "Remove " + esc(p.name), p.id) : ""}${btn("quiet", "closeModal", "Cancel")}`;
  } else {
    inner = `<h1>${modal.title}</h1><p class="sub">${modal.text}</p>${main(modal.act, modal.yes)}${btn("quiet", "closeModal", "Cancel")}`;
  }
  return `<div class="shade" role="dialog" aria-modal="true"><div class="box">${inner}</div></div>`;
}

// ---------- drawing ----------
const $app = document.getElementById("app"), $modal = document.getElementById("modal");
let lastView = "";
function draw() {
  save();
  const key = page !== "home" ? page : S.round ? S.round.phase + S.round.voter + shown : "home";
  const top = key === lastView && $app.querySelector(".body") ? $app.querySelector(".body").scrollTop : 0;
  $app.innerHTML = page !== "home" ? pages[page]() : S.round ? phases[S.round.phase](S.round) : pages.home();
  const body = $app.querySelector(".body");
  if (body) body.scrollTop = top;
  lastView = key;
  scaleStage();
  runClock();
}
function drawModal() {
  $modal.innerHTML = modalView();
  $app.inert = !!modal;
  const input = $modal.querySelector("input");
  if (input) { input.focus(); input.select(); }
}
function scaleStage() {
  const el = document.querySelector("[data-stage]");
  if (!el) return;
  const box = el.parentElement.getBoundingClientRect();
  el.style.transform = `scale(${Math.min(1.15, (box.width + 48) / 390, box.height / 600)})`;
}
window.addEventListener("resize", scaleStage);

function runClock() {
  clearInterval(tick);
  if (page !== "home" || !S.round || S.round.phase !== "talk") return;
  const paint = () => {
    const left = Math.max(0, Math.min(S.timer, Math.ceil((S.talkEnd - Date.now()) / 1000)));
    document.getElementById("clock").textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
    document.getElementById("ring").setAttribute("stroke-dashoffset", 779 * (1 - left / (S.timer || 1)));
    document.getElementById("talkTitle").textContent = left ? "Talk it out" : "Time is up!";
    return left;
  };
  if (paint()) tick = setInterval(() => { if (!paint()) { clearInterval(tick); if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } }, 250);
}

// ---------- actions ----------
function goPage(p) { back.push(page); page = p; torch = false; }
function goBack() { page = back.pop() || "home"; torch = false; }
const say = (form, msg) => (form.querySelector(".err").textContent = msg);

const actions = {
  open: goPage,
  back: goBack,
  edit(id) { modal = { type: "player", id }; },
  closeModal() { modal = null; },
  removePlayer(id) { S.players = S.players.filter((p) => p.id !== id); modal = null; },
  onlyCat(c) { S.cats = [c]; },
  mixAll() { const list = allCats(); S.cats = S.cats.length === list.length ? ["Food"] : list; },
  cat(c) { if (!S.cats.includes(c)) S.cats.push(c); else if (S.cats.length > 1) S.cats = S.cats.filter((x) => x !== c); },
  impostors(v) { S.impostors = +v; },
  timer(v) { S.timer = +v; },
  askReset() { modal = { title: "Set all scores to 0?", text: "Names stay as they are.", yes: "Set to 0", act: "reset" }; },
  reset() { S.players.forEach((p) => (p.score = 0)); modal = null; },
  delOwn(i) { S.own.splice(+i, 1); if (!S.own.length) { S.cats = S.cats.filter((c) => c !== OWN); if (!S.cats.length) S.cats = ["Food"]; } },
  start() { S.round = newRound(S.players, S.cats, S.own, S.used, S.impostors); page = "home"; back = []; torch = false; shown = false; },
  torch() {
    if (Date.now() < lockTap) return;
    torch = !torch;
    if (torch && page === "home") S.round.seen = true;
  },
  // A short pause stops a double tap from showing the next player's word.
  pass() { torch = false; lockTap = Date.now() + 700; passPhone(S.round); },
  peek(id) { peek = id; page = "peek"; torch = false; lockTap = Date.now() + 400; },
  peekDone() { peek = null; page = "home"; back = []; torch = false; },
  talk() { if (S.timer) { S.round.phase = "talk"; S.talkEnd = Date.now() + S.timer * 1000; } else startVote(S.round); },
  vote() { startVote(S.round); },
  cast(id) { castVote(S.round, id); },
  undo() { undoVote(S.round); },
  reveal() { shown = false; closeVote(S.round); addScores(); },
  nextClue() { nextClueRound(S.round); },
  showWords() { shown = true; },
  guess(a) { const [id, v] = a.split(":"); S.round.guesses[id] = v === "1"; },
  finish() { finish(S.round); addScores(); },
  again() { S.round = null; },
  quit() { S.round = null; modal = null; page = "home"; back = []; torch = false; }
};
function addScores() {
  const r = S.round;
  if (r.phase === "result") S.players.forEach((p) => (p.score += r.points[p.id] || 0));
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const hadModal = !!modal;
  actions[b.dataset.act](b.dataset.arg);
  draw();
  if (hadModal || modal) drawModal();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, clean = (v) => v.replace(/\s+/g, " ").trim(), same = (a, b) => a.toLowerCase() === b.toLowerCase();
  if (f.dataset.form === "player") {
    const name = clean(f.elements.namedItem("name").value), id = modal.id;
    if (!name) return say(f, "Type a name");
    if (S.players.some((p) => p.id !== id && same(p.name, name))) return say(f, "This name is already in the game");
    const p = S.players.find((x) => x.id === id);
    if (p) p.name = name; else if (S.players.length < MAX_PLAYERS) S.players.push({ id: uid(), name, score: 0 });
    modal = null;
    draw(); drawModal();
  } else {
    const a = clean(f.elements.namedItem("a").value), b = clean(f.elements.namedItem("b").value);
    if (!a || !b) return say(f, "Type both words");
    if (same(a, b)) return say(f, "The two words must be different");
    if (S.own.some((p) => (same(p[0], a) && same(p[1], b)) || (same(p[0], b) && same(p[1], a)))) return say(f, "You already added this pair");
    S.own.unshift([a, b]);
    draw();
    document.querySelector("input[name=a]").focus();
  }
});
// Never leave a word on the screen when the phone is locked or the app is left.
document.addEventListener("visibilitychange", () => { if (document.hidden && torch) { torch = false; draw(); } });

// Called by the phone's back button. Returns false when the app should close.
window.onPhoneBack = () => {
  if (modal) modal = null;
  else if (page !== "home") { if (page === "peek") actions.peekDone(); else goBack(); }
  else if (S.round && S.round.phase === "result") S.round = null;
  else if (S.round && (S.round.phase === "vote" || S.round.phase === "counted") && undoVote(S.round)) { /* one vote back */ }
  else if (S.round) modal = { title: "Stop this round?", text: "The words of this round will not come again.", yes: "Stop the round", act: "quit" };
  else return false;
  draw(); drawModal();
  return true;
};

draw();
if (document.fonts) document.fonts.load('40px "Lilita One"').then(draw);
