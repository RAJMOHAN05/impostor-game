// Game flow: setup, then five rounds of secret words, talk, vote, reveal and scoreboard.
{
const $ = id => document.getElementById(id), W = World, panel = $('panel');
const CATS = Object.keys(PAIRS), QUICK = ['Food','Bollywood','Cricket'], MIN = 3, MAX = 8, ROUNDS = 5, POINTS = 10, ESCAPE = 20, TALK = 120;
// Phones that still hold only the earlier sample names get the new ones; names people typed stay.
const OLD_NAMES = ['Aman','Rohan','Priya','Sana','Kabir'];
// Names typed in version 1 of the app come along with the update.
function fromVersion1() { const old = JSON.parse(localStorage.getItem('impostor-v1')); return { names:((old && old.players) || []).map(p => p.name) }; }
let names = ['Sujal','Pankaj','Ayush','Raj','Shreya','Mishti'], cats = ['Food'], used = [], round = null, match = null, busy = false;
try { const s = JSON.parse(localStorage.getItem('impostor-train')) || fromVersion1(); if (Array.isArray(s.names) && s.names.length >= MIN && s.names.join() !== 'Sujal,Mishti,Shreya,Pankaj,Raj,Ayush' && !s.names.every(n => OLD_NAMES.includes(n) || /^Player \d$/.test(n))) names = s.names.slice(0,MAX).map(n => String(n).slice(0,12)); const c = (s.cats || (s.cat === 'Mix all' ? CATS : [s.cat])).filter(x => CATS.includes(x)); if (c.length) cats = c; if (Array.isArray(s.used)) used = s.used; } catch {}
const save = () => { try { localStorage.setItem('impostor-train', JSON.stringify({ names, cats, used })); } catch {} };
const pick = list => list[Math.floor(Math.random()*list.length)];
// A pair that was played never comes back, in later games too, until every pair of the chosen categories is used up.
// "used" holds the first word of each played pair, oldest first (no word is in two pairs).
function newPair() {
  const pool = cats.flatMap(c => PAIRS[c]), old = new Set(used); let fresh = pool.filter(p => !old.has(p[0]));
  if (!fresh.length) { const last = new Set(used.slice(-ROUNDS*2)), mine = new Set(pool.map(p => p[0])); used = used.filter(w => !mine.has(w) || last.has(w)); fresh = pool.filter(p => !last.has(p[0])); }
  const pair = pick(fresh); used.push(pair[0]); save(); return pair;
}

// ---------- sound, made in code so the game stays offline ----------
let audio = null, sound = true;
function wake() { if (!sound) return; try { audio = audio || new AudioContext(); if (audio.state === 'suspended') audio.resume().catch(() => {}); } catch { sound = false; } }
function tone(freq, len, vol=.05, type='triangle', delay=0) { if (!sound || !audio) return; const t = audio.currentTime+delay, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.04); g.gain.exponentialRampToValueAtTime(.0001,t+len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+len); }
let noise = null;
function hiss(len, vol, freq, delay=0) { if (!sound || !audio) return; if (!noise) { noise = audio.createBuffer(1,audio.sampleRate,audio.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1; }
  const t = audio.currentTime+delay, s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+len); s.connect(f).connect(g).connect(audio.destination); s.start(t); s.stop(t+len); }
const whistle = () => { for (const f of [311,370,466]) { tone(f,.4,.03,'sawtooth'); tone(f,1.1,.03,'sawtooth',.5); } };
const chug = seconds => { for (let t = 0; t < seconds; t += .62) for (const d of [0,.13]) hiss(.09,.14,320,t+d); };
const sob = () => { for (const [f,d] of [[520,0],[470,.32],[430,.6],[390,1.15]]) { if (!sound || !audio) return; const t = audio.currentTime+d, o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f*1.12,t); o.frequency.exponentialRampToValueAtTime(f*.72,t+.26); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.06,t+.04); g.gain.exponentialRampToValueAtTime(.0001,t+.28); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.3); hiss(.12,.05,1900,d+.28); } };
const slide = () => hiss(.4,.07,1500);
$('sound').onclick = () => { sound = !sound; if (sound) wake(); else { if (audio) audio.close(); audio = null; noise = null; } $('sound').setAttribute('aria-pressed', sound); $('waves').toggleAttribute('hidden', !sound); $('cross').toggleAttribute('hidden', sound); };

// ---------- small page helpers ----------
function el(tag, props={}, ...kids) { const e = document.createElement(tag); for (const k in props) k.startsWith('aria') || k === 'maxlength' ? e.setAttribute(k, props[k]) : e[k] = props[k]; e.append(...kids); return e; }
const go = (text, onclick, disabled=false) => el('button', { className:'go', type:'button', textContent:text, onclick, disabled });
function say(title, sub='') { $('title').textContent = title; $('sub').textContent = sub; }
function fill(sheet, ...kids) { panel.className = sheet ? 'sheet' : ''; panel.replaceChildren(...kids); panel.scrollTop = 0; edges(); }
function edges() { W.frameEdges($('head').offsetHeight, panel.offsetHeight); }
addEventListener('resize', edges);
// Runs one step at a time, so a double tap can't skip a player.
const step = fn => async () => { if (busy) return; busy = true; wake(); try { await fn(); } finally { busy = false; } };
const darken = to => W.tween(.35, v => $('dark').style.opacity = to ? v : 1-v);
async function rollTo(i, seconds=2) { const from = W.state.at, to = i*W.PITCH; if (Math.abs(to-from) < .01) return; if (!W.calm) chug(seconds); await W.tween(seconds, v => W.state.at = from + (to-from)*v); }

// ---------- setup ----------
function setup() {
  round = match = null; say('One of you is the impostor'); W.look('setup'); W.setPlayers(names.map((n,i) => n.trim() || `Player ${i+1}`)); drawSetup();
}
function drawSetup() {
  const list = el('div', { id:'names' });
  names.forEach((n,i) => { const input = el('input', { id:`player-${i}`, value:n, maxlength:12, autocomplete:'off', 'aria-label':`Name of player ${i+1}` });
    input.oninput = () => { names[i] = input.value; W.setPlayers(names.map((x,k) => x.trim() || `Player ${k+1}`)); save(); };
    const box = el('div', { className:'name' }, input);
    if (names.length > MIN) box.append(el('button', { type:'button', textContent:'×', 'aria-label':`Remove ${n || 'player '+(i+1)}`, onclick:() => { names.splice(i,1); save(); setup(); } }));
    list.append(box); });
  if (names.length < MAX) list.append(el('button', { id:'add', type:'button', textContent:'Add player', onclick:() => { names.push(`Player ${names.length+1}`); save(); setup(); const f = $(`player-${names.length-1}`); f.focus(); f.select(); } }));
  const all = cats.length === CATS.length, one = cats.length === 1 && QUICK.includes(cats[0]), chip = (text, on, onclick, id='') => el('button', { id, type:'button', className:'chip', textContent:text, 'aria-pressed':on, onclick });
  const row = el('div', { className:'row' }, ...QUICK.map(c => chip(c, one && cats[0] === c, () => { cats = [c]; save(); drawSetup(); })), chip('Mix all', all, () => { cats = [...CATS]; save(); drawSetup(); }),
    chip(all || one ? `See all ${CATS.length}` : cats.length === 1 ? cats[0] : `${cats.length} picked`, !all && !one, chooseCats, 'more'));
  fill(true, el('h2', { textContent:`${names.length} players, ${names.length} coaches` }), list, el('h2', { textContent:'Pick a category' }), row, go('Start the train', step(start)));
}
// All categories on one sheet: tap to switch each one on or off.
function chooseCats() {
  say('Pick categories', 'One, or as many as you like');
  const done = go('', () => { say('One of you is the impostor'); drawSetup(); }), all = el('button', { type:'button', className:'chip', onclick:() => { cats = cats.length === CATS.length ? ['Food'] : [...CATS]; draw(); } });
  const chips = CATS.map(c => el('button', { type:'button', className:'chip', textContent:c, onclick:() => { if (!cats.includes(c)) cats.push(c); else if (cats.length > 1) cats = cats.filter(x => x !== c); draw(); } }));
  const draw = () => { save(); chips.forEach((b,i) => b.setAttribute('aria-pressed', cats.includes(CATS[i]))); const full = cats.length === CATS.length; all.textContent = full ? 'Clear all' : `Mix all ${CATS.length}`; all.setAttribute('aria-pressed', full); done.textContent = cats.length === 1 ? `Done: ${cats[0]}` : `Done: ${cats.length} picked`; };
  fill(true, el('div', { id:'cats' }, all, ...chips), done); draw(); edges();
}
async function start() {
  names = names.map((n,i) => n.trim() || `Player ${i+1}`); save(); W.setPlayers(names);
  match = { no:0, scores:names.map(() => 0) }; await board();
}
async function board() {
  let pair = newPair(); match.no++;
  if (Math.random() < .5) pair = [pair[1],pair[0]];
  round = { word:pair[0], odd:pair[1], imp:Math.floor(Math.random()*names.length), votes:[], first:pick(names) };
  whistle(); fill(false); say(`Round ${match.no} of ${ROUNDS}`, 'All aboard!'); W.look('coach', 2); await rollTo(0, 3.4); arrive(0);
}

// ---------- secret words ----------
function arrive(i) {
  round.at = i; W.look('coach'); say(`For ${names[i]} only`, 'Everyone else, look away');
  fill(false, go('Open the door', step(() => openDoor(i))));
}
async function openDoor(i) {
  round.open = true; W.setWord(i === round.imp ? round.odd : round.word); W.look('open', 3.4); slide(); fill(false);
  await W.tween(.7, v => W.setOpen(i,v)); tone(1200,.05,.03,'square');
  say(`${names[i]}, this is your word`, 'Remember it. Do not say it.');
  await W.tween(.35, W.setTorch);
  // Shown last, so the first tap on it always counts.
  const next = names[i+1]; fill(false, go(next ? `Next: ${next}` : 'Everyone is ready', step(() => leave(i))));
}
async function leave(i) {
  fill(false); say(names[i+1] ? `Pass the phone to ${names[i+1]}` : 'Doors closed'); slide();
  await W.tween(.25, v => W.setTorch(1-v)); W.look('coach', 3); await W.tween(.45, v => W.setOpen(i,1-v)); round.open = false; W.setWord(' ');
  await W.tween(.25, v => W.setLit(i,v));
  if (i+1 < names.length) { await rollTo(i+1); arrive(i+1); } else await talk();
}

// ---------- talk while the train runs, with two minutes on the clock ----------
let beat = 0;
const clock = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
async function talk() {
  whistle(); await darken(true); W.jump(0); W.place('run'); W.state.scroll = 24; W.look('run', 2, true);
  say(`${round.first} starts`, 'Give one clue each. Do not say your word.');
  const time = el('div', { id:'time', textContent:clock(TALK) }); time.setAttribute('role','timer'); fill(false, time, go('Vote now', step(vote)));
  W.state.speed = 9; const mine = ++beat, end = Date.now()+TALK*1000; let shown = TALK;
  // Counted from the real clock, so it stays right when the phone screen sleeps.
  const tick = setInterval(() => { if (mine !== beat) return clearInterval(tick); const left = Math.max(0,Math.ceil((end-Date.now())/1000)); if (left === shown) return; shown = left; time.textContent = clock(left); time.classList.toggle('low', left <= 10);
    if (left === 0) { clearInterval(tick); time.textContent = 'Time is up'; whistle(); edges(); } else if (left <= 5) tone(880,.12,.05); }, 200);
  if (!W.calm) (async () => { while (mine === beat) { chug(.9); await W.tween(1, () => {}); } })();
  await darken(false);
}

// ---------- vote: the phone goes round once more ----------
async function vote() { beat++; await darken(true); W.state.speed = 0; W.state.scroll = 0; W.place('station'); W.jump(0); W.look('vote', 3, true); ballot(0); await darken(false); }
function ballot(v) {
  let choice = -1; say(`${names[v]}, who is the impostor?`, 'Vote in secret, then pass the phone');
  const confirm = go('Pick a name', step(async () => { round.votes[v] = choice; tone(660,.2,.05); if (v+1 < names.length) { ballot(v+1); await rollTo(v+1,.9); } else await reveal(); }), true);
  const row = el('div', { className:'row' }, ...names.flatMap((n,i) => i === v ? [] : [el('button', { type:'button', className:'chip', textContent:n, 'aria-pressed':false })]));
  const ids = names.map((_,i) => i).filter(i => i !== v);
  [...row.children].forEach((b,k) => b.onclick = step(async () => { choice = ids[k]; for (const x of row.children) x.setAttribute('aria-pressed', x === b); confirm.disabled = false; confirm.textContent = `Vote for ${names[choice]}`; await rollTo(choice,.9); }));
  fill(true, row, confirm);
}

// ---------- the coach with the most votes leaves the train ----------
async function reveal() {
  const { imp } = round, got = names.map((_,i) => round.votes.filter(v => v === i).length), most = Math.max(...got), tied = names.map((_,i) => i).filter(i => got[i] === most);
  // With a tie the train picks one of them.
  const out = round.out = pick(tied), caught = out === imp, right = names.map((_,i) => round.votes[i] === imp);
  // Voting for the real impostor earns 10. The impostor earns 20 when another coach is sent off.
  const gain = right.map((ok,i) => i === imp ? (caught ? 0 : ESCAPE) : ok ? POINTS : 0);
  gain.forEach((n,i) => { match.scores[i] += n; });
  fill(false); say('The votes are in'); await darken(true); W.jump(0);
  W.place('yard'); const s = W.state.split = { i:out, main:30, odd:30, close:0 }; W.look('branch', 2, true);
  say(tied.length > 1 ? 'It is a tie!' : 'Whose coach will leave?', tied.length > 1 ? 'The train will pick one coach' : 'The one with the most votes'); whistle(); await darken(false); if (!W.calm) chug(5);
  // Same speed until the coach is clear of the main line, then it slows down alone.
  await W.tween(2.6, v => { s.main = s.odd = 30 - 25*v; }, t => t);
  W.look('result', 1.6); hiss(.9,.1,2600);
  const main = W.tween(5.5, t => { s.main = 5 - 53*t - 45*t*t; s.close = Math.min(1,t*1.6); }, t => t);
  await W.tween(1.04, t => { s.odd = 5 - 10*t + 5*t*t; }, t => t);
  await main;
  const plural = n => `${n} ${n === 1 ? 'vote' : 'votes'}`; slide();
  if (caught) { tone(196,.7,.07,'sawtooth'); tone(147,1,.07,'sawtooth',.25); await W.tween(.7, v => { W.setOpen(out,v); W.setSpy(out,v); }); say(`${names[imp]} was the impostor!`, `Caught with ${plural(most)}`); }
  else {
    W.look('sad', 1.8); await W.tween(.7, v => { W.setOpen(out,v); W.setSad(out,v); });
    say(`${names[out]} is innocent!`, `Sent off with ${plural(most)}`); const mine = ++beat; (async () => { while (mine === beat) { sob(); await W.tween(2.99, () => {}); } })();
    await W.tween(2.6, () => {}); say(`${names[imp]} was the impostor!`, `Escaped: +${ESCAPE} points`);
  }
  const word = (label, w, cls='') => el('div', { className:cls }, el('span', { textContent:label }), el('b', { textContent:w }));
  fill(true, el('div', { className:'words' }, word('Everyone’s word', round.word), word(`${names[imp]}’s word`, round.odd, 'odd')),
    el('div', { id:'votes' }, ...names.map((n,i) => el('div', { className:right[i] ? 'hit' : '' }, `${n} `, el('span', { textContent:`voted ${names[round.votes[i]]}` })))),
    go('Scoreboard', step(async () => scoreboard(gain))));
}

// ---------- scoreboard ----------
function scoreboard(gain) {
  const { scores, no } = match, best = Math.max(...scores), last = no >= ROUNDS, leaders = names.filter((_,i) => scores[i] === best);
  const order = names.map((_,i) => i).sort((a,b) => scores[b]-scores[a] || a-b);
  if (last) { say(best === 0 ? 'Nobody scored' : leaders.length === 1 ? `${leaders[0]} wins!` : 'It is a tie!', best && leaders.length > 1 ? leaders.join(', ') : `After ${ROUNDS} rounds`); whistle(); }
  else say('Scoreboard', `Round ${no} of ${ROUNDS} done`);
  const list = el('ol', { id:'scores' }, ...order.map(i => { const place = 1+scores.filter(s => s > scores[i]).length;
    return el('li', { className:best && scores[i] === best ? 'top' : '' }, el('span', { className:'place', textContent:place }), el('b', { textContent:names[i] }), el('span', { className:'gain', textContent:gain[i] ? `+${gain[i]}` : '' }), el('strong', { textContent:scores[i] })); }));
  fill(true, list, last ? go('Play again', step(() => leaveYard(setup))) : go(`Start round ${no+1}`, step(() => leaveYard(board))),
    ...(last ? [] : [el('button', { type:'button', className:'quiet', textContent:'End game', onclick:step(() => leaveYard(setup)) })]));
}
async function leaveYard(then) {
  beat++; await darken(true); W.setSpy(round.out,0); W.setSad(round.out,0);
  names.forEach((_,i) => { W.setOpen(i,0); W.setLit(i,0); }); W.state.split = null; W.place('station'); W.jump(W.START); W.look('setup', 3, true);
  if (then === setup) setup(); else fill(false); await darken(false); if (then !== setup) await then();
}

// The phone's back button: 'done' was handled here, 'ask' means a game is on, 'close' leaves the app.
window.onPhoneBack = () => { if ($('cats')) { panel.querySelector('.go').click(); return 'done'; } return match ? 'ask' : 'close'; };

W.canvas.onclick = () => { if (round && !round.open && panel.children.length === 1 && panel.textContent === 'Open the door') panel.firstChild.click(); };
const fonts = Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), ...[700,800,900].map(w => document.fonts.load(`${w} 17px Nunito`))]), new Promise(r => setTimeout(r,2500))]).catch(() => {});
Promise.all([fonts, W.ready]).then(() => { setup(); W.start(); $('wait').remove(); });
}
