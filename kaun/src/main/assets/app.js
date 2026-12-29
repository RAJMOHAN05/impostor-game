const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const PATHS = {
  help: "M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z",
  gear: "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z",
  groups: "M12 12.75c1.63 0 3.07.39 4.24.9 1.08.48 1.76 1.56 1.76 2.73V18H6v-1.61c0-1.18.68-2.26 1.76-2.73 1.17-.52 2.61-.91 4.24-.91zM4 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm1.13 1.1c-.37-.06-.74-.1-1.13-.1-.99 0-1.93.21-2.78.58A2.01 2.01 0 0 0 0 16.43V18h4.5v-1.61c0-.83.23-1.61.63-2.29zM20 13c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm4 3.43c0-.81-.48-1.53-1.22-1.85A6.95 6.95 0 0 0 20 14c-.39 0-.76.04-1.13.1.4.68.63 1.46.63 2.29V18H24v-1.57zM12 6c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3z",
  globe: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  right: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  share: "M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z",
  star: "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  play: "M8 5v14l11-7z",
  lock: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z",
  close: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  add: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  skip: "m6 18 8.5-6L6 6v12zM16 6v12h2V6h-2z",
};
const icon = (n, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="${PATHS[n]}"/></svg>`;
const CROWN = `<svg viewBox="0 0 48 44" width="43" height="40" style="fill:#ffd93b" stroke="#111" stroke-width="3" stroke-linejoin="round"><path d="M7 32 4 12l11 8 9-15 9 15 11-8-3 20z"/><rect x="7" y="32" width="34" height="8" rx="2"/></svg>`;
const FINGER = `<svg viewBox="0 0 70 56" width="70" height="56" style="fill:none" stroke="#1d1a00" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.500 27A17.500 17.500 0 1 1 34 11.500M10.500 25A11 11 0 1 1 29.500 14.500"/><path d="M37 46 19.500 25.500c-3-3.600 1.900-8 5.100-4.600L37 33.500l-3.500-8.500c-1.700-4.400 4.300-6.400 6.200-2.300l1.300 2.600c-.6-4.300 5-5.300 6.700-1.500l1 2.200c0-3.700 4.900-4.200 6.500-.9l8.200 12c4 6.700 2.300 11-1.900 16.500H25c-5.200 0-5.700-6.800-.4-7.300z"/></svg>`;
const MASK = `<svg class="o" viewBox="0 0 47 86" preserveAspectRatio="none"><path fill-rule="evenodd" d="M23.500 0C38 0 47 10 47 25v36c0 15-9 25-23.500 25S0 76 0 61V25C0 10 9 0 23.500 0zM6 30l14 9c-1 8-12 8-14-1zM41 30l-14 9c1 8 12 8 14-1z"/></svg>`;
const LOGO = `<span class="logo" aria-label="Kaun Imposter?"><b>KAUN</b><i>IMP${MASK}STER?</i></span>`;
const COLORS = [["#ffe63b", "#f4e99e"], ["#00ffff", "#86f5f7"], ["#9a2eff", "#c79af5"], ["#ff4fb9", "#f5b2d6"], ["#7dff3b", "#bdf69a"], ["#ff9a2e", "#f8c795"], ["#ff4b4b", "#f6a3a3"], ["#3b8bff", "#9ec3f6"], ["#2effa4", "#97f5cb"]];

/* Saved on this phone */
const DEFAULTS = { mode: "classic", names: [], cats: [...FREE], count: 1, timer: false, minutes: 3, hint: true, troll: false, gift: false, open: false, lang: 0, mem: { games: 0, streak: {}, used: [] } };
let S = { ...DEFAULTS };
try { S = { ...S, ...JSON.parse(localStorage.kaun || "{}") }; } catch { /* first start */ }
if (S.names.length < 3) S.names = [1, 2, 3].map(n => "Player " + n);
const save = () => { localStorage.kaun = JSON.stringify(S); };
const t = (k, ...a) => { const v = TEXT[k][S.lang]; return typeof v === "function" ? v(...a) : v; };
const catName = c => c[2 + S.lang];

/* The layout is 480 units wide. Short, wide screens get more units so everything fits. */
const wide = Math.max(480, Math.ceil(890 * screen.width / screen.height));
$("#vp").content = `width=${wide},user-scalable=no`;
window.setInsets = (top, bottom, width) => {
  const k = innerWidth / width;
  document.documentElement.style.setProperty("--t", top * k + "px");
  document.documentElement.style.setProperty("--b", bottom * k + "px");
};

let toastTimer;
function toast(text) {
  $("#toast").textContent = text; $("#toast").classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("#toast").classList.remove("on"), 2200);
}
function shareText(text) {
  if (window.Phone) Phone.share(text);
  else if (navigator.share) navigator.share({ text }).catch(() => {});
  else toast(text);
}

/* Home */
const head = (e, k, wideGap = true) => `<div class="head hand ${wideGap ? "wide" : ""}"><span class="e">${e}</span>${t(k)}</div>`;
const arrow = `<span class="arrow">${icon("right", 30)}</span>`;
function drawHome() {
  document.documentElement.lang = S.lang ? "hi" : "en";
  S.count = Math.min(S.count, Rules.maxImposters(S.names.length));
  const chips = S.cats.length === CATS.length ? `<span class="chip hand bold">${t("allCats")}</span>`
    : CATS.filter(c => S.cats.includes(c[0])).map(c => `<span class="chip hand bold"><span class="e">${c[1]}</span>${esc(catName(c))}</span>`).join("");
  $("#home").innerHTML = `<div class="col">
    <div class="top"><button class="icon tap" style="left:15px" data-do="help" aria-label="${t("help")}">${icon("help", 38)}</button>${LOGO}
      <button class="icon tap" style="right:18px" data-do="settings" aria-label="${t("settings")}">${icon("gear", 38)}</button></div>
    <section class="card" style="padding-top:21px;padding-bottom:23px">${head("🎮", "mode", false)}
      <div class="modes"><button class="tap ${S.mode === "classic" ? "on" : ""}" data-do="mode" data-v="classic">${icon("groups", 27)}${t("classic")}</button><button class="tap ${S.mode === "online" ? "on" : ""}" data-do="mode" data-v="online">${icon("globe", 27)}${t("online")}</button></div>
      <div class="about"><p><b>${t("classic")}:</b> ${t("aboutClassic")}</p><p><b>${t("online")}:</b> ${t("aboutOnline")}</p></div>
      ${S.mode === "online" ? `<button class="dark tap" style="margin-top:18px;height:58px" data-do="enter">${t("enterCode")}</button>` : ""}
    </section>
    <button class="card tap" style="padding-top:21px;padding-bottom:25px" data-do="players">${head("✋", "players", false)}
      <div class="chips" style="margin-top:14px">${S.names.map(n => `<span class="chip hand bold">${icon("edit", 17)}${esc(n)}</span>`).join("")}</div>${arrow}</button>
    <button class="card tap" style="padding-top:21px;padding-bottom:26px" data-do="cats">${head("🐔", "categories")}<div class="chips" style="margin-top:14px">${chips}</div>${arrow}</button>
    <button class="card tap" style="padding-top:20px;height:98px" data-do="count">${head("🥷", "imposters")}<div class="sub hand" style="margin-top:14px">${t("nImp", S.count)}</div>${arrow}</button>
    <div class="card tap ${S.timer ? "on" : ""}" style="padding-top:20px;height:98px" data-do="time" role="button">${head("⏰", "time")}<div class="sub hand" style="margin-top:14px">${S.timer ? t("mins", S.minutes) : t("off")}</div><button class="switch" data-do="timer" role="switch" aria-checked="${S.timer}" aria-label="${t("time")}"></button></div>
    <button class="card tap ${S.hint ? "on" : ""}" style="padding-top:20px;padding-bottom:17px;min-height:119px" data-do="hint" role="switch" aria-checked="${S.hint}">${head("💡", "hint")}<div class="sub hand" style="margin-top:14px;line-height:20.5px;width:330px">${t("hintSub")}</div><span class="switch"></span></button>
    ${S.gift ? `<button class="card tap ${S.troll ? "on" : ""}" style="padding-top:20px;padding-bottom:17px;min-height:98px" data-do="troll" role="switch" aria-checked="${S.troll}">${head("😈", "troll")}<div class="sub hand" style="margin-top:14px;width:330px">${t("trollSub")}</div><span class="switch"></span></button>`
      : `<button class="card gift tap" data-do="gift" style="padding-top:20px">${head("🎁", "gift")}<div class="sub hand" style="margin-top:9px">${t("giftSub")}</div>${arrow}</button>`}
    <div class="support hand"><span>❤️</span> ${t("support")}</div>
    <button class="yellow hand bold tap" data-do="share">${icon("share", 22)}${t("share")}</button>
    <button class="yellow hand bold tap" data-do="review">${icon("star", 23)}${t("review")}</button>
  </div>
  <div class="bar"><div class="col"><button class="crown tap" data-do="premium" aria-label="${t("premium")}">${CROWN}</button><button class="start hand bold tap" data-do="start">${icon("play", 34)}${t("start")}</button></div></div>`;
}

/* Sheets and questions. The phone's back button closes the top one. */
const layers = [];
function layer(html, onClick) {
  const el = document.createElement("div");
  el.className = "layer"; el.innerHTML = `<div class="shade"></div>${html}`;
  const me = { el, close() {
    const i = layers.indexOf(me); if (i < 0) return;
    layers.splice(i, 1); el.classList.add("out"); el.style.pointerEvents = "none";
    setTimeout(() => el.remove(), $(".ask", el) ? 0 : 210);
  } };
  el.addEventListener("click", e => {
    if (e.target.classList.contains("shade")) return me.close();
    const b = e.target.closest("[data-do]"); if (b) onClick(b.dataset.do, b, me);
  });
  $("#layers").append(el); layers.push(me); return me;
}
const sheet = (body, onClick, cls = "") => layer(`<div class="sheet ${cls}" role="dialog">${body}</div>`, onClick);
const ask = (title, text, yes) => layer(`<div class="ask hand" role="alertdialog"><h3>${t(title)}</h3><p>${t(text)}</p><div><button class="tap" data-do="no">${t("cancel")}</button><button class="tap" data-do="yes">${t("yes")}</button></div></div>`,
  (d, b, l) => { l.close(); if (d === "yes") yes(); });
const okButton = (k = "confirm") => `<button class="dark tap" data-do="ok">${t(k)}</button>`;

function catsSheet() {
  let pick = [...S.cats];
  const rows = () => CATS.map(c => {
    const locked = !S.open && !FREE.includes(c[0]), on = pick.includes(c[0]);
    return `<button class="row tap ${on ? "on" : ""}" data-do="cat" data-v="${c[0]}"><span class="e">${c[1]}</span>${esc(catName(c))}<span class="end">${locked ? icon("lock", 21) : on ? "✓" : ""}</span></button>`;
  }).join("");
  const l = sheet(`<h2>${t("pickCats")}</h2><p class="small">${t("pickCatsSub")}</p><div class="scroll fades" id="rows">${rows()}</div>${okButton()}`, (d, b) => {
    if (d === "ok") { if (!pick.length) return toast(t("min1")); S.cats = pick; save(); drawHome(); return l.close(); }
    const v = b.dataset.v;
    if (!S.open && !FREE.includes(v)) return premiumSheet(() => { pick.push(v); $("#rows", l.el).innerHTML = rows(); });
    pick = pick.includes(v) ? pick.filter(x => x !== v) : [...pick, v];
    $("#rows", l.el).innerHTML = rows();
  }, "tall");
}

function premiumSheet(done) {
  sheet(`<div class="big"><div class="crown">${CROWN}</div></div><h2>${t("premium")}</h2><p class="small" style="margin-bottom:26px">${t(S.open ? "unlocked" : "premiumSub")}</p>${okButton(S.open ? "close" : "unlock")}`, (d, b, l) => {
    l.close(); if (S.open) return;
    S.open = true; save(); toast(t("unlocked")); if (done) done();
  });
}

function playersSheet() {
  let names = [...S.names];
  const rows = () => names.map((n, i) => `<div class="name"><label>${icon("edit", 21)}<input maxlength="14" value="${esc(n)}" data-i="${i}" aria-label="${t("player")} ${i + 1}"></label><button class="tap" data-do="del" data-v="${i}" aria-label="Remove ${esc(n)}">${icon("close", 26)}</button></div>`).join("");
  const redraw = () => { $(".names", l.el).innerHTML = rows(); };
  const add = () => {
    const box = $(".add input", l.el); let n = box.value.trim();
    if (names.length >= 20) return toast(t("max20"));
    if (!n) { let k = names.length + 1; while (names.includes("Player " + k)) k++; n = "Player " + k; }
    names.push(n); box.value = ""; redraw(); $(".names", l.el).scrollTop = 1e6;
  };
  const l = sheet(`<h2>${t("editPlayers")}</h2><p class="small" style="font-weight:700;color:#777">${t("range")}</p><p class="small" style="margin-top:8px">${t("tapName")}</p>
    <div class="names scroll">${rows()}</div><div class="add"><input maxlength="14" placeholder="${t("addName")}" enterkeyhint="done"><button class="tap" data-do="add" aria-label="${t("addName")}">${icon("add", 25)}</button></div>${okButton()}`, (d, b) => {
    if (d === "add") add();
    if (d === "del") { if (names.length <= 3) return toast(t("min3")); names.splice(+b.dataset.v, 1); redraw(); }
    if (d === "ok") {
      if ($(".add input", l.el).value.trim()) { const before = names.length; add(); if (names.length === before) return; }
      const clean = names.map((n, i) => n.trim() || "Player " + (i + 1));
      if (new Set(clean.map(n => n.toLowerCase())).size < clean.length) return toast(t("sameName"));
      S.names = clean; save(); drawHome(); l.close();
    }
  });
  l.el.addEventListener("input", e => { if (e.target.dataset.i) names[e.target.dataset.i] = e.target.value; });
  l.el.addEventListener("keydown", e => { if (e.key === "Enter") { if (e.target.dataset.i) e.target.blur(); else add(); } });
}

function choiceSheet(title, sub, values, label, now, done) {
  let v = now;
  const rows = () => values.map(x => `<button class="row plain tap ${x === v ? "on" : ""}" data-do="v" data-v="${x}">${label(x)}<span class="end">${x === v ? "✓" : ""}</span></button>`).join("");
  const l = sheet(`<h2>${title}</h2><p class="small">${sub}</p><div class="scroll" id="rows" style="margin:22px 0 7px">${rows()}</div>${okButton()}`, (d, b) => {
    if (d === "ok") { done(v); save(); drawHome(); return l.close(); }
    v = +b.dataset.v; $("#rows", l.el).innerHTML = rows();
  });
}
function settingsSheet() {
  const l = sheet(`<h2>${t("settings")}</h2><p class="small">${t("language")}</p><div style="margin-top:14px">${["English", "हिन्दी"].map((n, i) => `<button class="row plain tap ${S.lang === i ? "on" : ""}" data-do="lang" data-v="${i}">${n}<span class="end">${S.lang === i ? "✓" : ""}</span></button>`).join("")}</div>${okButton("close")}<p class="note">${t("offline")}<br>Kaun Imposter? 1.0</p>`, (d, b) => {
    l.close(); if (d === "lang") { S.lang = +b.dataset.v; save(); drawHome(); }
  });
}
function enterSheet() {
  const l = sheet(`<h2>${t("enterCode")}</h2><p class="small">${t("codeSub")}</p><textarea placeholder="KI1..."></textarea>${okButton()}`, () => {
    const r = Rules.decode($("textarea", l.el).value);
    if (!r) return toast(t("badCode"));
    l.close(); openRoom(r);
  });
}
const ACTIONS = {
  help: () => sheet(`<h2>${t("help")}</h2><ul class="steps scroll">${t("helpSteps").map(s => { const [e, x] = s.split("|"); return `<li><span>${e}</span>${x}</li>`; }).join("")}</ul>${okButton("gotIt")}`, (d, b, l) => l.close()),
  settings: settingsSheet, players: playersSheet, cats: catsSheet, premium: () => premiumSheet(), enter: enterSheet,
  mode: b => { S.mode = b.dataset.v; save(); drawHome(); },
  count: () => { const m = Rules.maxImposters(S.names.length); choiceSheet(t("pickImp"), t("pickImpSub", Rules.rangeText(S.names.length), m), [1, 2, 3].slice(0, m), x => t("nImp", x), S.count, v => { S.count = v; }); },
  time: () => (S.timer ? choiceSheet(t("pickTime"), t("pickTimeSub"), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], x => t("mins", x), S.minutes, v => { S.minutes = v; }) : flick("timer")),
  timer: () => flick("timer"), hint: () => flick("hint"), troll: () => flick("troll"),
  gift: () => { S.gift = true; save(); drawHome(); sheet(`<div class="big">😈</div><h2 style="margin-top:14px">${t("giftT")}</h2><p class="small" style="margin-bottom:26px">${t("giftB")}</p>${okButton("turnOn")}`, (d, b, l) => { l.close(); S.troll = true; save(); drawHome(); }); },
  share: () => shareText(t("shareMsg")), review: () => toast(t("noStore")),
  start: () => { const r = Rules.round({ names: S.names, count: S.count, cats: S.cats, hint: S.hint, troll: S.gift && S.troll }, WORDS, S.mem); r.minutes = S.timer ? S.minutes : 0; save(); S.mode === "online" ? openRoom(r, true) : openCards(r); },
};
function flick(k) {
  S[k] = !S[k]; save();
  const card = $(`#home .card[data-do="${k === "timer" ? "time" : k}"]`);
  card.classList.toggle("on", S[k]); // lets the switch slide
  ($("[role=switch]", card) || card).setAttribute("aria-checked", S[k]);
  if (k === "timer") $(".sub", card).textContent = S.timer ? t("mins", S.minutes) : t("off");
}
$("#home").addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) ACTIONS[b.dataset.do](b); });

/* Game */
let ticking;
const game = $("#game");
function openGame(html, low) {
  clearInterval(ticking);
  $("#home").hidden = true; game.hidden = false; game.scrollTop = 0; game.onclick = null;
  game.innerHTML = `<div class="col">${html}<div class="badge ${low ? "low" : ""}">${LOGO}</div><button class="x tap" id="quit" aria-label="${t("quitQ")}">${icon("close", 38)}</button></div>`;
  $("#quit").onclick = quit;
}
// Coming back keeps the place where the home screen was scrolled to.
let homeTop = 0;
$("#home").addEventListener("scroll", () => { if (!$("#home").hidden) homeTop = $("#home").scrollTop; });
function goHome() { const y = homeTop; clearInterval(ticking); game.hidden = true; game.innerHTML = ""; $("#home").hidden = false; $("#home").scrollTop = y; }
function quit() { ask("quitQ", "quitSub", goHome); }

function fit(el, max) { let s = parseFloat(getComputedStyle(el).fontSize); while (el.offsetWidth > max && s > 16) el.style.fontSize = --s + "px"; }

function openCards(r, order = r.names.map((_, i) => i)) {
  openGame(`<div class="stage"></div>`);
  const stage = $(".stage");
  let at = 0;
  const show = slide => {
    const i = order[at], last = at === order.length - 1, [c, c2] = COLORS[i % COLORS.length], name = esc(r.names[i]);
    const imp = r.imps.includes(i);
    stage.className = "stage" + (slide ? " in" : "");
    stage.innerHTML = `<div class="mover" style="--c:${c};--c2:${c2}"><div class="turn wob" role="button" aria-label="${t("hold")}">
      <div class="face front"><div class="who hand"><span>${name}</span></div><p>${t("dont")}</p><div class="finger">${FINGER}</div><strong>${t("hold")}</strong></div>
      <div class="face back"></div></div></div>`;
    const card = $(".turn", stage), back = $(".back", stage);
    fit($(".front .who span", stage), 318);
    let finger = null, seen = false;
    const hide = e => { if (finger === null || (e && e.pointerId !== undefined && e.pointerId !== finger)) return; finger = null; card.classList.remove("show"); setTimeout(() => { if (finger === null) back.innerHTML = ""; }, 260); };
    card.addEventListener("pointerdown", e => {
      if (finger !== null || stage.classList.contains("out")) return;
      finger = e.pointerId; try { card.setPointerCapture(finger); } catch { /* pointer already gone */ }
      back.innerHTML = `<div class="who hand"><span>${name}</span></div>` + (imp ? `<div class="word imp">${t("you")}${r.hints[i] ? `<small>${t("hintIs")}${esc(r.hints[i])}</small>` : ""}</div>` : `<div class="word hand bold">${esc(r.word)}</div>`);
      fit($(".who span", back), 340);
      card.classList.remove("wob"); void card.offsetWidth; card.classList.add("show");
      if (!seen) {
        seen = true;
        setTimeout(() => {
          const b = document.createElement("button");
          b.className = "next shake"; b.innerHTML = icon("skip", 25) + t(last ? "start" : "next");
          b.onclick = () => {
            if (finger !== null || stage.classList.contains("out")) return;
            back.innerHTML = ""; b.classList.remove("shake"); b.style.opacity = .2; stage.classList.add("out");
            setTimeout(() => (last ? openTalk(r) : (at++, show(true))), 310);
          };
          stage.append(b);
        }, 200);
      }
    });
    // Lifting the finger, or leaving the app, always turns the card back.
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => card.addEventListener(n, hide));
    stage.hideCard = hide;
  };
  show(false);
}
const hideNow = () => { const s = $(".stage"); if (s && s.hideCard) s.hideCard(); };
document.addEventListener("visibilitychange", hideNow);
addEventListener("blur", hideNow);
addEventListener("contextmenu", e => { if (!e.target.closest("input,textarea")) e.preventDefault(); });

function openTalk(r) {
  openGame(`<div class="talk"><h1 class="hand">${t("started")}</h1><p class="first">${t("firstUp", esc(r.names[r.first]))}</p>${r.minutes ? `<div class="clock"></div>` : ""}
    <button class="white tap" id="reveal">${t("reveal")}</button><button class="under hand tap" id="again">${t("newGame")}</button></div>`, true);
  $("#reveal").onclick = () => ask("revealQ", "revealSub", () => openAnswer(r));
  $("#again").onclick = goHome;
  if (r.minutes) {
    const end = Date.now() + r.minutes * 60000, clock = $(".clock");
    const tick = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      clock.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : t("timeUp");
      if (!s) { clock.classList.add("done"); clearInterval(ticking); }
    };
    tick(); ticking = setInterval(tick, 250);
  }
}
function openAnswer(r) {
  openGame(`<div class="talk" style="padding-top:calc(var(--t) + 128px)"><div class="label hand">${t("imposters")}:</div><div class="imps">${r.everyone ? t("everyone") : r.imps.map(i => esc(r.names[i])).join("<br>")}</div><div class="line"></div>
    ${r.everyone ? `<div class="big">😈</div>` : `<div class="label hand">${t("word")}:</div><div class="answer hand">${esc(r.word)}</div>`}<button class="new hand bold tap" id="again">${t("newGame")}</button></div>`, true);
  $("#again").onclick = goHome;
}
function openRoom(r, host) {
  const code = Rules.encode(r);
  openGame(`<div class="talk">${host ? `<h1 class="hand" style="font-size:24px">${t("room")}</h1><p class="small" style="margin-top:12px;color:#666">${t("roomSub")}</p><div class="code">${code}</div><button class="dark tap" id="send">${t("send")}</button>` : ""}
    <div class="label hand">${t("who")}</div>${r.names.map((n, i) => `<button class="row tap" data-i="${i}">${esc(n)}<span class="end">${icon("right", 26)}</span></button>`).join("")}</div>`, true);
  if (host) $("#send").onclick = () => shareText(t("codeMsg", code));
  game.onclick = e => { const b = e.target.closest("[data-i]"); if (b) { game.onclick = null; openCards(r, [+b.dataset.i]); } };
}

/* Android's back button: "close" leaves the app */
window.onPhoneBack = () => {
  if (layers.length) { layers[layers.length - 1].close(); return "stay"; }
  if (!game.hidden) { quit(); return "stay"; }
  return "close";
};
drawHome();
