/* English Club LIVE · Session 4 (Christmas at home) — host-driven, synced over a public MQTT broker.
   Nothing is stored server-side except short-lived retained messages, which the host wipes with "End session".
   Every activity scores automatically, and the host is warned before leaving an activity with no points. */
{
const VER = 1;
const BROKERS = { H: "wss://broker.hivemq.com:8884/mqtt", E: "wss://broker.emqx.io:8084/mqtt" };
const PFX = "yvc-englishclub-s4";
const KEY = "ec4live_v1";
const qs = new URLSearchParams(location.search);
const TEST_BROKER = qs.get("broker"); // local testing only

let L = {}; try { L = JSON.parse(localStorage.getItem(KEY) || "{}") } catch (e) { L = {} }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L)) } catch (e) {} };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LV = { b: "Beginner", i: "Intermediate", a: "Advanced" };
const lvTag = l => `<span class="lv ${l}">${LV[l] || ""}</span>`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
function seed(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19 }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296 } }
const sshuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const uid = () => Math.random().toString(36).slice(2, 10);
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\b(a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();
function toast(m) { const t = $("toast"); if (!t) return; t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2200) }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p || 40) } catch (e) {} };

/* ---------------- sound ---------------- */
let actx = null;
const AC = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); return actx } catch (e) { return null } };
function tone(f, d, at, type, vol) { const a = AC(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type || "sine"; o.frequency.value = f; o.connect(g); g.connect(a.destination); const t = a.currentTime + (at || 0); g.gain.setValueAtTime(vol || .22, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.start(t); o.stop(t + d + .02) }
function beep(n) { for (let k = 0; k < (n || 3); k++) tone(880, .22, k * .25) }
const tick = () => tone(1400, .05, 0, "square", .08);
function boomSnd() { const a = AC(); if (!a) return; try { const len = a.sampleRate * .9, b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = "lowpass"; f.frequency.value = 700; s.buffer = b; s.connect(f); f.connect(g); g.connect(a.destination); g.gain.value = .9; s.start() } catch (e) {} tone(70, .8, 0, "sine", .5) }
const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, k) => tone(f, k === 5 ? .6 : .18, k * .16, "triangle", .2));
const ding = () => { tone(988, .12, 0, "triangle", .18); tone(1319, .25, .1, "triangle", .18) };
document.addEventListener("click", () => { const a = AC(); a && a.resume && a.resume() }, { once: true });

/* keep host + TV screens awake (timers and the bomb run there) */
let wl = null;
async function wake() { try { if ((L.role === "host" || L.role === "tv") && navigator.wakeLock && !wl && document.visibilityState === "visible") { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null }) } } catch (e) {} }
document.addEventListener("visibilitychange", wake); document.addEventListener("click", wake);

/* ---------------- dialogs ---------------- */
let mCb = null, confOpen = null;
window.mClose = () => { $("modal").classList.remove("on"); mCb = null; confOpen = null };
window.mOk = () => { const cb = mCb; const i = $("mIn"); const v = i ? i.value : true; mClose(); cb && cb(v) };
function sheet(html) { $("sheet").innerHTML = html; $("modal").classList.add("on") }
function ask(title, cb, ph, val) { mCb = cb; sheet(`<h3 style="font-size:24px;margin-bottom:12px">${esc(title)}</h3><input class="in" id="mIn" placeholder="${esc(ph || "")}" value="${esc(val || "")}" maxlength="140" autocomplete="off"><div class="row" style="margin-top:14px"><button class="btn alt" onclick="mClose()">Cancel</button><button class="btn" onclick="mOk()">OK</button></div>`); const i = $("mIn"); i.onkeydown = e => { if (e.key === "Enter") mOk() }; setTimeout(() => i.focus(), 60) }
function sure(title, cb, yes, sub) { mCb = cb; sheet(`<h3 style="font-size:24px;margin-bottom:${sub ? 6 : 16}px">${esc(title)}</h3>${sub ? `<p class="muted" style="margin:0 0 16px">${sub}</p>` : ""}<div class="row"><button class="btn alt" onclick="mClose()">Cancel</button><button class="btn coral" onclick="mOk()">${esc(yes || "Yes")}</button></div>`) }

/* ---------------- agenda ---------------- */
const AG = [
 { id: "join", e: "🎄", n: "Welcome & Join", at: "0:00", min: 5, t: 300,
   say: "Welcome to the Christmas session! Scan the QR, write your name and choose your level. Your phone also has a SECRET MISSION for tonight… don't show it to anybody!",
   steps: ["Put the QR on the TV (Tools → TV screen) or show your phone.", "Everyone joins; you see them appear live.", "Explain the secret missions: they run ALL NIGHT. Complete one → pick the person → they confirm on their phone → +3 automatically.", "Golden rule: Spanish = a random penalty on every phone 😈"],
   pts: "Secret missions +3 each, all night" },
 { id: "bomb", e: "💣", n: "Pass the Bomb", at: "0:05", min: 12, t: 0,
   say: "The bomb is on someone's phone! Say a word for the category, then pass the bomb to anybody. No repeated words! When it explodes… boom!",
   steps: ["Tap Start round. The bomb appears on a random phone with a category for their level.", "Holder says a word and taps a name to pass it. Can't pass it straight back.", "Nobody knows when it explodes (20–45 s). Repeated word or silence? The group shouts and they must say another one.", "BOOM → everyone else gets +1 automatically, and the victim gets a penalty. The victim starts the next round. Play 6–8 rounds."],
   pts: "Explosion: everyone else +1 (automatic)" },
 { id: "tune", e: "🎵", n: "Name That Tune", at: "0:17", min: 25, t: 0,
   say: "Music time! A song is going to play. Listen, and when the options appear on your phone, choose the song FAST. The fastest correct answer wins more points!",
   steps: ["Choose 🎄 Christmas or 🎧 Pop. Tap ▶ YouTube or ▶ Spotify: the song opens there. Play it on the speaker and come back here.", "Phones show 4 options after 10 seconds of music. First correct +3, second +2, everybody else correct +1.", "Results appear when everybody has answered (or after 30 s).", "🎤 Spotlight: the fastest person answers a short question about the song in English. Tap ✅ +1. Then next song!"],
   pts: "Fastest +3 · 2nd +2 · Correct +1 · Spotlight +1 (automatic)" },
 { id: "bl", e: "🤥", n: "Fake or Fact?", at: "0:42", min: 18, t: 0,
   say: "A crazy fact with a missing word appears. Write a FAKE answer that sounds real. Then find the real one among everybody's lies!",
   steps: ["Tap New fact. Everybody writes a fake answer (90 s). Voting starts automatically when all are in.", "Read the options out loud (or ask the authors to read).", "Everybody votes for the TRUE one. Results appear when all have voted.", "Ask the best liar: Why did you write that? 4–5 facts."],
   pts: "Find the truth +2 · Each person you fool +1 (automatic)" },
 { id: "brk", e: "☕", n: "Break & Missions", at: "1:00", min: 10, t: 600,
   say: "Break time! Food, drinks… and secret missions. Talk to people and complete your mission. English only!",
   steps: ["Start the 10-minute timer: it shows on every phone.", "Remind them: missions give +3 and they're confirmed by the other person."],
   pts: "Secret missions +3 each" },
 { id: "emo", e: "😀", n: "Emoji Movies", at: "1:10", min: 10, t: 0,
   say: "Emojis = a movie! Choose the right movie on your phone, FAST. Then the fastest person tells us about the movie.",
   steps: ["Tap New emojis. Everybody sees them + 4 options at the same time.", "Fastest correct +3, second +2, everybody else correct +1. Results appear when everybody has answered (20 s max).", "🎤 Spotlight: the fastest one answers a question about the movie. Tap ✅ +1.", "Play 6–8 movies."],
   pts: "Fastest +3 · 2nd +2 · Correct +1 · Spotlight +1 (automatic)" },
 { id: "spell", e: "🔊", n: "Listen & Spell", at: "1:20", min: 10, t: 0,
   say: "Listen to the speaker! You'll hear a word and a sentence. Type the word on your phone. Correct spelling, and fast!",
   steps: ["Choose Easy, Medium or Hard. Tap 🔊 Say it: your phone (on the speaker) says the word, a sentence, and the word again.", "Everybody types it. Tap 🔊 again to repeat.", "Correct spelling: fastest +3, second +2, the rest +1. Results when everybody has answered (40 s max).", "Start easy, finish hard 🔥"],
   pts: "Fastest correct +3 · 2nd +2 · Correct +1 (automatic)" },
 { id: "stop", e: "✋", n: "Stop!", at: "1:30", min: 12, t: 0,
   say: "Our classic Stop, in English! A letter appears. Write a name, an animal, a food, a place and a thing with that letter. The first to finish presses STOP!",
   steps: ["Tap New letter. Everybody fills the 5 categories in English.", "When someone finishes, they press ✋ STOP: everybody gets 5 more seconds.", "Check the words: tap a word to reject it if it's wrong or in Spanish.", "Unique word +2, repeated word +1. Points are given with Give points, New letter or Next."],
   pts: "Unique word +2 · Repeated +1 (automatic)" },
 { id: "gift", e: "🎁", n: "Worst Gift Ever", at: "1:42", min: 14, t: 0,
   say: "Christmas gifts! One person opens a terrible gift on the screen and must say thank you like they LOVE it. Everybody else rates the performance!",
   steps: ["Tap Random (or a name). Everybody sees the gift at the same time.", "The timer starts: they talk until it ends (30 / 40 / 60 s by level).", "Phones switch to rating automatically: 👏 1–3.", "When everybody rated, the points go to the performer automatically."],
   pts: "Applause 👏 = 1–3 points (automatic)" },
 { id: "chat", e: "🗣️", n: "Speed Chat", at: "1:56", min: 16, t: 0,
   say: "Find your partner on the phone and talk! Everybody also has a SECRET WORD: use it naturally in the conversation. Your partner will try to guess it!",
   steps: ["Tap New round: the app makes pairs (or a trio) and gives everybody questions + a secret word.", "2:30 to talk. You MUST use your secret word at least once.", "Time's up → phones ask: which was your partner's secret word? (3 options)", "Results appear automatically. Play 4 rounds with new partners."],
   pts: "Catch your partner's word +2 · Not caught +1 (automatic)" },
 { id: "end", e: "🏆", n: "Missions, MVP & Podium", at: "2:12", min: 12, t: 0,
   say: "Thank you everybody! First: the secret missions report. Then vote for tonight's MVP… and the winner!",
   steps: ["Read the missions report on the screen. Ask some people to tell the story.", "Everybody votes MVP on their phone (not themselves). Reveal → +3.", "Tap Show podium: the winner and the awards appear on every screen 🏆", "Ask: What new word did you learn today? Then Tools → End session."],
   pts: "MVP +3" }
];
const AGI = id => AG.findIndex(a => a.id === id);
const ACTN = id => { const a = AG[AGI(id)]; return a ? a.e + " " + a.n : id === "mis" ? "🕵️ Missions" : "➕ Bonus" };
const SCORED = ["bomb", "tune", "bl", "emo", "spell", "stop", "gift", "chat", "end"];

/* ---------------- MQTT ---------------- */
let cli = null, online = false;
const T = s => `${PFX}/${L.room}/${s}`;
function brokerFor(room) { return TEST_BROKER || BROKERS[(room || "H")[0]] || BROKERS.H }
function connect() {
  if (cli) { try { cli.end(true) } catch (e) {} cli = null }
  if (!window.mqtt) { setOnline(false); return }
  cli = mqtt.connect(brokerFor(L.room), { clientId: "ec4_" + uid(), keepalive: 30, reconnectPeriod: 2000, connectTimeout: 8000, clean: true });
  cli.on("connect", () => {
    setOnline(true);
    if (L.role === "host") { cli.subscribe(T("up")); pushAll(true); H.players.forEach(p => sendPriv(p.id)) }
    else if (L.role === "tv") cli.subscribe(T("s"));
    else { cli.subscribe(T("s")); cli.subscribe(T("p/" + L.me.id)); sendJoin() }
  });
  cli.on("close", () => setOnline(false)); cli.on("offline", () => setOnline(false)); cli.on("error", () => setOnline(false));
  cli.on("message", (topic, buf) => {
    let m = null; const s = buf.toString();
    if (!s) { if (topic.endsWith("/s") && L.role !== "host") { P.pub = null; render() } return }
    try { m = JSON.parse(s) } catch (e) { return }
    if (L.role === "host") { if (topic === T("up")) hostIn(m) }
    else if (topic === T("s")) playerPub(m); else playerPriv(m);
  });
}
function setOnline(v) { online = v; const d = $("dot"); if (d) { d.className = "dot " + (v ? "ok" : "off"); d.title = v ? "Connected" : "Reconnecting…" } }
const pub = (t, obj, retain) => { if (cli && online) cli.publish(T(t), obj === "" ? "" : JSON.stringify(obj), { qos: 1, retain: !!retain }) };

/* ================= HOST ================= */
let H = null;
function hostInit() {
  if (!L.h) L.h = { act: "join", players: [], timer: { run: false, left: 300, total: 300, at: 0 }, ann: "", pen: null, tab: "run", votes: {}, feed: [], log: [], pf: [],
    bomb: { round: 0, phase: "idle", used: [] }, yn: { n: 0, phase: "idle", done: [] }, bl: { n: 0, phase: "idle", subs: {}, used: [] },
    gift: { n: 0, phase: "idle", done: [], used: [] }, chat: { round: 0, phase: "idle", used: {} }, scene: { n: 0, phase: "idle", done: [] }, tune: { n: 0, phase: "idle", used: { x: [], p: [] }, ans: {} },
    mvp: { phase: "vote" }, mis: { pend: {}, conf: {}, done: [] }, podium: 0, privPen: {}, penN: {} };
  H = L.h; if (!H.tune) H.tune = { n: 0, phase: "idle", used: { x: [], p: [] }, ans: {} };
  if (!H.emo) H.emo = { n: 0, phase: "idle", used: [], ans: {} };
  if (!H.spell) H.spell = { n: 0, phase: "idle", used: { b: [], i: [], a: [] }, ans: {} };
  if (!H.stop) H.stop = { n: 0, phase: "idle", subs: {}, rej: {} };
}
const P_ = id => H.players.find(p => p.id === id);
const phoneIds = () => H.players.filter(p => !p.id.startsWith("m_")).map(p => p.id);
const nm = id => { const src = L.role === "host" ? H.players : (P.pub ? P.pub.players : []); const p = src.find(x => x.id === id); return p ? p.name : "?" };
function feed(txt) { H.feed.unshift({ txt, at: Date.now() }); H.feed = H.feed.slice(0, 30) }
/* the ONLY way points change: logged per activity, so nothing is forgotten and the breakdown is exact */
function addPts(id, d, why, act) { const p = P_(id); if (!p || !d) return; p.score += d; const a = act || H.act; H.log.push({ id, d, a, at: Date.now() }); H.pf.unshift({ n: p.name, d, w: why || "", at: Date.now() }); H.pf = H.pf.slice(0, 8) }
const actPts = a => H.log.filter(x => x.a === a && x.d > 0).reduce((s, x) => s + x.d, 0);
function breakdown(id, log) { const o = {}; (log || H.log).filter(x => x.id === id).forEach(x => { o[x.a] = (o[x.a] || 0) + x.d }); return o }
const tally = k => { const t = {}; Object.values(H.votes[k] || {}).forEach(c => { t[c] = (t[c] || 0) + 1 }); return t };
const vc = k => Object.keys(H.votes[k] || {}).length;
const mdone = id => H.mis.done.filter(x => x.by === id).length;

function hostPublic() {
  const pl = H.players.map(p => ({ id: p.id, name: p.name, level: p.level, score: p.score, md: mdone(p.id), mp: H.mis.pend[p.id] ? H.mis.pend[p.id].to : null }));
  const o = { v: VER, act: H.act, players: pl, timer: H.timer, ann: H.ann, pen: H.pen, pf: H.pf, podium: H.podium, sent: Date.now() };
  const B = H.bomb; o.bomb = { round: B.round, phase: B.phase, holder: B.holder, from: B.from, cat: B.cat, boomId: B.boomId, passes: B.passes || 0 };
  const Y = H.yn; o.yn = { n: Y.n, phase: Y.phase, seat: Y.seat, sec: Y.sec, claim: Y.claim, catcher: Y.catcher, done: Y.done };
  const Bl = H.bl; o.bl = { n: Bl.n, phase: Bl.phase, sent: Object.keys(Bl.subs || {}), votes: vc("bl" + Bl.n) };
  if (Bl.qi != null && Bl.qi >= 0) { const q = BLUFF[Bl.qi]; o.bl.e = q[0]; o.bl.q = q[1] }
  if (Bl.phase === "vote") o.bl.opts = Bl.opts.map(x => ({ t: x.t }));
  if (Bl.phase === "reveal") { const t = tally("bl" + Bl.n); o.bl.opts = Bl.opts.map((x, k) => ({ t: x.t, tr: !!x.tr, by: x.by, nv: t[k] || 0 })); o.bl.lucky = Bl.lucky || []; o.bl.truth = BLUFF[Bl.qi][2] }
  const G = H.gift; o.gift = { n: G.n, phase: G.phase, who: G.who, gift: G.gift, votes: vc("gift" + G.n), pts: G.pts, done: G.done };
  const C = H.chat; o.chat = { round: C.round, phase: C.phase, pairs: C.pairs, votes: vc("cg" + C.round) }; if (C.phase === "reveal") o.chat.res = C.res;
  const S = H.scene; o.scene = { n: S.n, phase: S.phase, actors: S.actors, roles: S.roles, place: S.place, problem: S.problem, votes: vc("sc" + S.n), pts: S.pts, done: S.done };
  const Tn = H.tune; o.tune = { n: Tn.n, phase: Tn.phase, pack: Tn.pack, opts: Tn.phase === "listen" || Tn.phase === "reveal" ? Tn.opts : null, answered: Object.keys(Tn.ans || {}), need: tuneNeed().length };
  if (Tn.phase === "reveal") Object.assign(o.tune, { song: TUNES[Tn.pack][Tn.si], ok: Tn.ok, res: Tn.res, spot: Tn.spot, spotQ: Tn.spotQ, spotDone: Tn.spotDone, picks: Tn.ans });
  const E = H.emo; o.emo = { n: E.n, phase: E.phase, q: E.n ? EMOJI[E.qi][0] : null, opts: E.phase !== "idle" ? E.opts : null, answered: Object.keys(E.ans || {}), need: phoneIds().length };
  if (E.phase === "reveal") Object.assign(o.emo, { title: EMOJI[E.qi][1], ok: E.ok, res: E.res, spot: E.spot, spotQ: E.spotQ, spotDone: E.spotDone, picks: E.ans });
  const Sp = H.spell; o.spell = { n: Sp.n, phase: Sp.phase, lv: Sp.lv, answered: Object.keys(Sp.ans || {}), need: phoneIds().length };
  if (Sp.phase === "reveal") Object.assign(o.spell, { word: SPELL[Sp.lv][Sp.wi][0], res: Sp.res, ans: Sp.ans });
  const St = H.stop; o.stop = { n: St.n, phase: St.phase, letter: St.letter, stopBy: St.stopBy, sent: Object.keys(St.subs || {}).filter(id => (St.subs[id] || []).some(x => x)) };
  if (St.phase === "review" || St.phase === "done") Object.assign(o.stop, { subs: St.subs, rej: St.rej, sc: stopScore() });
  const M = H.mvp; o.mvp = { phase: M.phase, votes: vc("mvp"), win: M.win };
  if (H.act === "end") { o.mis = H.mis.done; o.awards = awards(); o.bd = H.players.map(p => ({ id: p.id, b: breakdown(p.id) })) }
  return o;
}
let pubT = null;
function pushAll(now) { save(); clearTimeout(pubT); const f = () => pub("s", hostPublic(), true); now ? f() : pubT = setTimeout(f, 120) }
function privFor(id) {
  const o = { v: VER };
  if (H.privPen[id]) o.pen = H.privPen[id];
  if ((H.mis.conf[id] || []).length) o.conf = H.mis.conf[id];
  const C = H.chat; if (C.round && C.words && C.words[id]) o.chat = { round: C.round, word: C.words[id], opts: C.opts[id], target: C.target[id] };
  const S = H.scene; if (S.n && S.lines && S.lines[id]) o.line = { n: S.n, txt: S.lines[id] };
  return o;
}
function sendPriv(id) { if (L.me && id === L.me.id) { hostSelfPriv(); return } if (id.startsWith("m_")) return; pub("p/" + id, privFor(id), true) }
function hostSelfPriv() { const o = privFor(L.me.id); P.priv = o; if (o.pen && o.pen.at !== L.penSeen) { L.penSeen = o.pen.at; save(); setTimeout(() => showPen(o.pen, true), 50) } setTimeout(() => confCheck(o), 80) }
function hostIn(m) {
  if (!m || !m.id) return;
  if (m.t === "join") {
    let p = P_(m.id);
    if (!p) { p = { id: m.id, name: String(m.name || "Player").slice(0, 18), level: LV[m.level] ? m.level : "b", score: 0 }; H.players.push(p); toast("👋 " + p.name + " joined"); buzz(30); ding() }
    else { p.name = String(m.name || p.name).slice(0, 18); if (LV[m.level]) p.level = m.level }
    pushAll(); sendPriv(p.id); render(); return;
  }
  const p = P_(m.id); if (!p) return;
  if (m.t === "vote") { if (!openVote(m.k, m.id, m.c)) return; if (!H.votes[m.k]) H.votes[m.k] = {}; H.votes[m.k][m.id] = m.c; autoCheck(m.k); pushAll(); render(); return }
  if (m.t === "pass") { bombPass(m.id, m.to); return }
  if (m.t === "emo") { const E = H.emo; if (E.phase !== "q" || m.n !== E.n || E.ans[m.id] || ![0, 1, 2, 3].includes(+m.c)) return; E.ans[m.id] = { c: +m.c, ms: Math.max(0, Math.min(600000, +m.ms || 0)) }; pushAll(); render(); if (phoneIds().every(id => E.ans[id])) setTimeout(() => { if (H.emo.phase === "q" && H.emo.n === m.n) HA.emoReveal() }, 800); return }
  if (m.t === "spell") { const S = H.spell; if (S.phase !== "listen" || m.n !== S.n || S.ans[m.id]) return; const a = String(m.a || "").trim().slice(0, 40); if (!a) return; S.ans[m.id] = { a, ms: Math.max(0, Math.min(600000, +m.ms || 0)) }; pushAll(); render(); if (phoneIds().every(id => S.ans[id])) setTimeout(() => { if (H.spell.phase === "listen" && H.spell.n === m.n) HA.spellReveal() }, 800); return }
  if (m.t === "stw") { const St = H.stop; if ((St.phase !== "write" && St.phase !== "closing") || m.n !== St.n || !Array.isArray(m.w)) return; St.subs[m.id] = STOP_CATS.map((c, k) => String(m.w[k] || "").trim().slice(0, 30)); if (m.stop && St.phase === "write") { St.stopBy = m.id; St.phase = "closing"; setT(5, true); beep(1); feed("✋ STOP by " + p.name) } pushAll(); render(); return }
  if (m.t === "tune") { const Tn = H.tune; if (Tn.phase !== "listen" || m.n !== Tn.n || Tn.ans[m.id] || ![0, 1, 2, 3].includes(+m.c)) return; Tn.ans[m.id] = { c: +m.c, ms: Math.max(0, Math.min(600000, +m.ms || 0)) }; pushAll(); render(); if (tuneNeed().every(id => Tn.ans[id])) setTimeout(() => { if (H.tune.phase === "listen" && H.tune.n === m.n) HA.tuneReveal() }, 800); return }
  if (m.t === "caught") { const Y = H.yn; if (H.act !== "yn" || Y.phase !== "live" || m.id === Y.seat) return; if (Y.claim && Date.now() - Y.claimAt < 5000) return; Y.claim = m.id; Y.claimAt = Date.now(); feed(`🚨 ${p.name}: CAUGHT!`); beep(1); buzz([60, 40, 60]); pushAll(true); render(); return }
  if (m.t === "bl") { const B = H.bl; if (B.phase !== "write" || m.n !== B.n) return; const a = String(m.a || "").trim().slice(0, 50); if (!a) return; B.subs[m.id] = a; pushAll(); render(); if (phoneIds().every(id => B.subs[id])) setTimeout(() => { if (H.bl.phase === "write" && H.bl.n === m.n) HA.blVote() }, 700); return }
  if (m.t === "mis") { if (H.mis.pend[m.id] || !P_(m.to) || m.to === m.id || mdone(m.id) >= 4) return; const at = Date.now(); const txt = String(m.txt || "").slice(0, 160); H.mis.pend[m.id] = { to: m.to, txt, at }; (H.mis.conf[m.to] = H.mis.conf[m.to] || []).push({ from: m.id, txt, at }); feed(`🕵️ ${p.name} → ${nm(m.to)}: waiting for confirmation`); sendPriv(m.to); pushAll(); render(); return }
  if (m.t === "miscancel") { misResolve(m.id, false, true); return }
  if (m.t === "misok") { const c = (H.mis.conf[m.id] || []).find(x => x.from === m.from && x.at === m.at); if (!c) return; misResolve(m.from, !!m.ok); return }
}
const tuneNeed = () => phoneIds().filter(id => !id.startsWith("host_")); // the host is the DJ: knows the song
function misResolve(from, ok, cancel) {
  const pd = H.mis.pend[from]; if (!pd) return;
  H.mis.conf[pd.to] = (H.mis.conf[pd.to] || []).filter(x => !(x.from === from && x.at === pd.at));
  delete H.mis.pend[from];
  if (ok) { H.mis.done.push({ by: from, to: pd.to, txt: pd.txt }); addPts(from, 3, "secret mission ✅", "mis"); feed(`🕵️ ${nm(from)} completed a mission with ${nm(pd.to)} (+3)`); toast(`🕵️ +3 ${nm(from)}`); ding() }
  else if (!cancel) feed(`🕵️ ${nm(pd.to)} rejected ${nm(from)}'s mission`);
  sendPriv(pd.to); pushAll(); render();
}
function openVote(k, voter, c) {
  if (k === "bl" + H.bl.n) { const o = H.bl.opts && H.bl.opts[+c]; return H.bl.phase === "vote" && !!o && !o.by.includes(voter) }
  if (k === "gift" + H.gift.n) return H.gift.phase === "rate" && voter !== H.gift.who && [1, 2, 3].includes(+c);
  if (k === "sc" + H.scene.n) return H.scene.phase === "rate" && !(H.scene.actors || []).includes(voter) && [1, 2, 3].includes(+c);
  if (k === "cg" + H.chat.round) return H.chat.phase === "guess" && !!H.chat.opts && !!H.chat.opts[voter] && H.chat.opts[voter][+c] != null;
  if (k === "mvp") return H.mvp.phase === "vote" && voter !== c && !!P_(c);
  return false;
}
function autoCheck(k) {
  const ph = phoneIds();
  const all = elig => elig.length > 0 && elig.every(id => (H.votes[k] || {})[id] != null);
  if (k === "bl" + H.bl.n && all(ph)) setTimeout(() => { if (H.bl.phase === "vote" && "bl" + H.bl.n === k) HA.blReveal() }, 900);
  if (k === "gift" + H.gift.n && all(ph.filter(id => id !== H.gift.who))) setTimeout(() => { if (H.gift.phase === "rate" && "gift" + H.gift.n === k) HA.giftFinal() }, 900);
  if (k === "sc" + H.scene.n && all(ph.filter(id => !(H.scene.actors || []).includes(id)))) setTimeout(() => { if (H.scene.phase === "rate" && "sc" + H.scene.n === k) HA.sceneFinal() }, 900);
  if (k === "cg" + H.chat.round && all(ph.filter(id => H.chat.opts && H.chat.opts[id]))) setTimeout(() => { if (H.chat.phase === "guess" && "cg" + H.chat.round === k) HA.chatReveal() }, 900);
}

/* timer (host owns it) */
function tLeft(t) { return t.run ? Math.max(0, t.left - (Date.now() - t.at) / 1000) : t.left }
const setT = (s, run) => { H.timer = { run: !!run, left: s, total: s, at: Date.now() } };
function hT(cmd, s) {
  const t = H.timer;
  if (cmd === "set") { t.total = t.left = s; t.run = false; t.at = Date.now() }
  if (cmd === "go") { if (t.run) { t.left = tLeft(t); t.run = false } else if (t.left > 0) { t.run = true; t.at = Date.now(); if (H.act === "yn" && H.yn.phase === "ready") H.yn.phase = "live" } }
  if (cmd === "reset") { t.left = t.total; t.run = false; t.at = Date.now() }
  pushAll(true); render();
}
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") };
function onTimerEnd() {
  const a = H.act;
  if (a === "yn" && H.yn.phase === "live") HA.ynSurvive();
  else if (a === "tune" && H.tune.phase === "listen") HA.tuneReveal();
  else if (a === "emo" && H.emo.phase === "q") HA.emoReveal();
  else if (a === "spell" && H.spell.phase === "listen") HA.spellReveal();
  else if (a === "stop" && H.stop.phase === "write") { H.stop.phase = "closing"; setT(5, true) }
  else if (a === "stop" && H.stop.phase === "closing") HA.stopReview();
  else if (a === "bl" && H.bl.phase === "write") { if (Object.keys(H.bl.subs).length) HA.blVote() }
  else if (a === "bl" && H.bl.phase === "vote") HA.blReveal();
  else if (a === "gift" && H.gift.phase === "open") HA.giftRate();
  else if (a === "chat" && H.chat.phase === "talk") HA.chatGuess();
  else if (a === "scene" && H.scene.phase === "prep") HA.sceneAct();
  else if (a === "scene" && H.scene.phase === "act") HA.sceneRate();
}
let lastEnd = 0;
setInterval(() => {
  const t = L.role === "host" ? (H && H.timer) : (P.pub && P.pub.timer); if (!t) return;
  const left = tLeft(t);
  document.querySelectorAll(".tval").forEach(el => el.textContent = fmt(left));
  document.querySelectorAll(".timer").forEach(box => box.classList.toggle("run", !!t.run && left > 0));
  if (t.run && left <= 0 && lastEnd !== t.at) {
    lastEnd = t.at; beep(3); buzz([300, 120, 300]);
    document.querySelectorAll(".timer").forEach(box => { box.classList.remove("end"); void box.offsetWidth; box.classList.add("end") });
    if (L.role === "host") { t.run = false; t.left = 0; onTimerEnd(); pushAll(true); render() }
  }
  if (L.role === "host" && H && H.act === "bomb" && H.bomb.phase === "live" && Date.now() - H.bomb.start >= H.bomb.fuse) HA.bombBoom();
}, 200);
/* bomb ticking: holder's phone and the TV */
setInterval(() => {
  const B = L.role === "host" ? (H && H.act === "bomb" && H.bomb) : (P.pub && P.pub.act === "bomb" && P.pub.bomb); if (!B || B.phase !== "live") return;
  const me = L.me && L.me.id;
  if (L.role === "tv" || (me && B.holder === me && (L.role === "player" || (L.role === "host" && H.tab === "me")))) { tick(); if (L.role !== "tv") buzz(25) }
}, 650);
setInterval(() => { if (L.role === "host" && H && online) pushAll(true) }, 15000);

function timerBox(pre, host, big) {
  const t = host ? H.timer : (P.pub && P.pub.timer); if (!t) return "";
  return `<div class="timer ${t.run ? "run" : ""} ${big ? "tbig" : ""}"><div class="t tval">${fmt(tLeft(t))}</div><div class="sp"></div>${host ? `<button class="btn sm" onclick="hT('go')">${t.run ? "Pause" : "Start"}</button><button class="btn sm alt" onclick="hT('reset')">↺</button>` : big ? "" : `<span class="small muted">${t.run ? "⏱️ running" : "paused"}</span>`}</div>
${host && pre ? `<div class="presets">${pre.map(s => `<button onclick="hT('set',${s})">${s < 60 ? s + "s" : (s % 60 ? fmt(s) : s / 60 + " min")}</button>`).join("")}</div>` : ""}`;
}

/* ---------- host actions ---------- */
function doGo(i) { if (H.bomb.phase === "live") H.bomb.phase = "idle"; H.pen = null; H.act = AG[i].id; const a = AG[i]; if (a.t) setT(a.t, false); else setT(0, false); if (a.id === "end" && H.mvp.phase !== "reveal") H.mvp.phase = "vote"; pushAll(true); render(); window.scrollTo(0, 0) }
const HA = {
  go(i) {
    if (i < 0 || i >= AG.length) return;
    const cur = H.act;
    if (cur === "stop" && H.stop.phase === "review") HA.stopGive();
    if (i > AGI(cur) && SCORED.includes(cur) && !actPts(cur)) return sure(`⚠️ No points yet in ${ACTN(cur)}`, () => doGo(i), "Move on anyway", "Nobody has received points in this activity. Finish a round first, or use the Players tab to give points by hand.");
    doGo(i);
  },
  /* 💣 bomb */
  bombStart() {
    const ids = H.players.map(p => p.id); if (ids.length < 2) return toast("Need at least 2 players");
    const B = H.bomb; B.used = B.used || []; let pool = BOMB.map((x, k) => k).filter(k => !B.used.includes(k)); if (!pool.length) { B.used = []; pool = BOMB.map((x, k) => k) }
    B.cat = pick(pool); B.used.push(B.cat); B.round++; B.holder = B.boomId && P_(B.boomId) ? B.boomId : pick(ids); B.from = null; B.passes = 0;
    B.fuse = 20000 + Math.random() * 25000; B.start = Date.now(); B.phase = "live"; B.boomId = null;
    feed(`💣 Round ${B.round}: starts with ${nm(B.holder)}`); pushAll(true); render();
  },
  bombBoom() {
    const B = H.bomb; if (B.phase !== "live") return; B.phase = "boom"; B.boomId = B.holder;
    H.players.forEach(p => { if (p.id !== B.boomId) addPts(p.id, 1, "survived the bomb 💣") });
    feed(`💥 BOOM! ${nm(B.boomId)} exploded`); boomSnd(); buzz([400, 100, 400]);
    penFor(B.boomId, "💣 BOOM!");
    pushAll(true); render();
  },
  /* 🙊 yes/no */
  ynSeat(id) { const p = P_(id); if (!p) return; const Y = H.yn; Y.n++; Y.phase = "ready"; Y.seat = id; Y.sec = YNT[p.level]; Y.claim = null; Y.catcher = null; setT(Y.sec, false); pushAll(true); render() },
  ynRandom() { const left = H.players.filter(p => !H.yn.done.includes(p.id)); if (!left.length) return toast("Everybody has played! 🎉"); HA.ynSeat(pick(left).id) },
  ynGo() { const Y = H.yn; if (!Y.seat) return; Y.phase = "live"; Y.claim = null; H.timer.run = true; H.timer.at = Date.now(); pushAll(true); render() },
  ynConfirm(id) { const Y = H.yn; const c = id || Y.claim; if (!c || !Y.seat) return; Y.catcher = c; Y.claim = null; Y.phase = "caught"; H.timer.left = tLeft(H.timer); H.timer.run = false; addPts(c, 2, "caught " + nm(Y.seat) + " 🙊"); if (!Y.done.includes(Y.seat)) Y.done.push(Y.seat); beep(2); pushAll(true); render() },
  ynReject() { H.yn.claim = null; pushAll(true); render() },
  ynSurvive() { const Y = H.yn; if (Y.phase !== "live" && Y.phase !== "ready") return; Y.phase = "survived"; H.timer.run = false; H.timer.left = 0; addPts(Y.seat, 3, "survived the hot seat 🙊"); if (!Y.done.includes(Y.seat)) Y.done.push(Y.seat); fanfareSoon(); pushAll(true); render() },
  /* 🎵 name that tune */
  tuneNew(pack) {
    const T = H.tune; T.used = T.used || { x: [], p: [] }; T.used[pack] = T.used[pack] || []; const list = TUNES[pack];
    let pool = list.map((x, k) => k).filter(k => !T.used[pack].includes(k)); if (!pool.length) { T.used[pack] = []; pool = list.map((x, k) => k) }
    const si = pick(pool); T.used[pack].push(si);
    const order = shuffle([si].concat(shuffle(list.map((x, k) => k).filter(k => k !== si)).slice(0, 3)));
    T.opts = order.map(k => list[k][0]); T.ok = order.indexOf(si);
    T.n++; T.pack = pack; T.si = si; T.phase = "ready"; T.ans = {}; T.res = null; T.spot = null; T.spotQ = null; T.spotDone = false; setT(0, false);
    pushAll(true); render(); window.scrollTo(0, 0);
  },
  tunePlay() { const T = H.tune; if (T.phase !== "ready") return; T.phase = "listen"; setT(TUNE_DELAY + 30, true); pushAll(true); render() },
  tuneReveal() {
    const T = H.tune; if (T.phase !== "listen") return;
    const right = Object.entries(T.ans).filter(([id, a]) => a.c === T.ok).sort((x, y) => x[1].ms - y[1].ms);
    T.res = right.map(([id, a], k) => { const pts = k === 0 ? 3 : k === 1 ? 2 : 1; addPts(id, pts, k === 0 ? "fastest tune ⚡🎵" : "named the tune 🎵"); return { id, pts, ms: a.ms } });
    const cand = H.players.filter(p => !p.id.startsWith("host_"));
    const sp = right.length ? right[0][0] : (cand.length ? pick(cand).id : null); T.spot = sp; T.spotQ = pick(TUNE_SPOT[sp && P_(sp) ? P_(sp).level : "b"]); T.spotDone = false;
    T.phase = "reveal"; H.timer.run = false; H.timer.left = 0; ding(); pushAll(true); render();
  },
  tuneSpot(ok) { const T = H.tune; if (T.spotDone || !T.spot) return; if (ok) addPts(T.spot, 1, "talked about the song 🎤"); T.spotDone = ok ? "ok" : "skip"; pushAll(true); render() },
  /* 😀 emoji movies */
  emoNew() {
    const E = H.emo; E.used = E.used || []; let pool = EMOJI.map((x, k) => k).filter(k => !E.used.includes(k)); if (!pool.length) { E.used = []; pool = EMOJI.map((x, k) => k) }
    const qi = pick(pool); E.used.push(qi); const order = shuffle([qi].concat(shuffle(EMOJI.map((x, k) => k).filter(k => k !== qi)).slice(0, 3)));
    E.opts = order.map(k => EMOJI[k][1]); E.ok = order.indexOf(qi); E.qi = qi; E.n++; E.start = Date.now(); E.phase = "q"; E.ans = {}; E.res = null; E.spot = null; E.spotQ = null; E.spotDone = false; setT(20, true); pushAll(true); render(); window.scrollTo(0, 0);
  },
  emoReveal() {
    const E = H.emo; if (E.phase !== "q") return; const right = Object.entries(E.ans).filter(([id, a]) => a.c === E.ok).sort((x, y) => x[1].ms - y[1].ms);
    E.res = right.map(([id, a], k) => { const pts = k === 0 ? 3 : k === 1 ? 2 : 1; addPts(id, pts, k === 0 ? "fastest movie ⚡😀" : "guessed the movie 😀"); return { id, pts, ms: a.ms } });
    const sp = right.length ? right[0][0] : (H.players.length ? pick(H.players).id : null); E.spot = sp; E.spotQ = pick(EMO_SPOT[sp && P_(sp) ? P_(sp).level : "b"]); E.spotDone = false;
    E.phase = "reveal"; H.timer.run = false; H.timer.left = 0; ding(); pushAll(true); render();
  },
  emoSpot(ok) { const E = H.emo; if (E.spotDone || !E.spot) return; if (ok) addPts(E.spot, 1, "talked about the movie 🎤"); E.spotDone = ok ? "ok" : "skip"; pushAll(true); render() },
  /* 🔊 listen & spell */
  spellNew(lv) {
    const S = H.spell; S.used = S.used || { b: [], i: [], a: [] }; S.used[lv] = S.used[lv] || []; let pool = SPELL[lv].map((x, k) => k).filter(k => !S.used[lv].includes(k)); if (!pool.length) { S.used[lv] = []; pool = SPELL[lv].map((x, k) => k) }
    const wi = pick(pool); S.used[lv].push(wi); S.n++; S.lv = lv; S.wi = wi; S.phase = "ready"; S.ans = {}; S.res = null; setT(0, false); pushAll(true); render(); window.scrollTo(0, 0);
  },
  spellSay() { const S = H.spell; if (!S.n || S.phase === "reveal") return; const w = SPELL[S.lv][S.wi]; speak(`${w[0]}. ... ${w[1]} ... ${w[0]}.`); if (S.phase === "ready") { S.phase = "listen"; S.start = Date.now(); setT(40, true) } pushAll(true); render() },
  spellReveal() {
    const S = H.spell; if (S.phase !== "listen") return; const w = SPELL[S.lv][S.wi][0].toLowerCase(); const clean = a => String(a || "").toLowerCase().replace(/[^a-z]/g, "");
    const right = Object.entries(S.ans).filter(([id, a]) => clean(a.a) === w).sort((x, y) => x[1].ms - y[1].ms);
    S.res = right.map(([id, a], k) => { const pts = k === 0 ? 3 : k === 1 ? 2 : 1; addPts(id, pts, k === 0 ? "fastest speller ⚡🔊" : "spelled it right 🔊"); return { id, pts, ms: a.ms } });
    S.phase = "reveal"; H.timer.run = false; H.timer.left = 0; ding(); pushAll(true); render();
  },
  /* ✋ stop! */
  stopNew() {
    const St = H.stop; if (St.phase === "review") HA.stopGive(); St.usedL = St.usedL || []; let pool = STOP_LETTERS.filter(x => !St.usedL.includes(x)); if (!pool.length) { St.usedL = []; pool = STOP_LETTERS }
    St.letter = pick(pool); St.usedL.push(St.letter); St.n++; St.phase = "write"; St.subs = {}; St.rej = {}; St.stopBy = null; setT(120, true); pushAll(true); render(); window.scrollTo(0, 0);
  },
  stopNow() { const St = H.stop; if (St.phase !== "write") return; St.phase = "closing"; setT(5, true); pushAll(true); render() },
  stopReview() { const St = H.stop; if (St.phase !== "closing" && St.phase !== "write") return; St.phase = "review"; H.timer.run = false; H.timer.left = 0; ding(); pushAll(true); render() },
  stopRej(id, k) { const St = H.stop; if (St.phase !== "review") return; const key = id + "|" + k; St.rej[key] = !St.rej[key]; pushAll(); render() },
  stopGive() { const St = H.stop; if (St.phase !== "review") return; const sc = stopScore(); Object.entries(sc.pts).forEach(([id, v]) => { if (v) addPts(id, v, "Stop! letter " + St.letter + " ✋", "stop") }); St.phase = "done"; ding(); pushAll(true); render() },
  /* 🤥 fake or fact */
  blNew() {
    const B = H.bl; B.used = B.used || []; let k = BLUFF.findIndex((x, j) => !B.used.includes(j)); if (k < 0) { B.used = []; k = 0 }
    B.used.push(k); B.qi = k; B.n++; B.phase = "write"; B.subs = {}; B.opts = null; B.lucky = []; H.votes["bl" + B.n] = {}; setT(90, true); pushAll(true); render();
  },
  blSkip() { const B = H.bl; if (B.phase !== "write") return; HA.blNew() },
  blVote() {
    const B = H.bl; if (B.phase !== "write") return; const subs = B.subs || {}; if (!Object.keys(subs).length) return toast("Nobody has written yet");
    const q = BLUFF[B.qi], truthN = q[3].map(norm).concat(norm(q[2])); const map = {}; B.lucky = [];
    Object.entries(subs).forEach(([id, a]) => { const n = norm(a); if (!n) return; if (truthN.includes(n)) { B.lucky.push(id); return } (map[n] = map[n] || { t: a, by: [] }).by.push(id) });
    B.opts = shuffle(Object.values(map).concat([{ t: q[2], tr: true, by: [] }])); B.phase = "vote"; H.votes["bl" + B.n] = {}; setT(60, true); pushAll(true); render();
  },
  blReveal() {
    const B = H.bl; if (B.phase !== "vote") return; const k = "bl" + B.n;
    Object.entries(H.votes[k] || {}).forEach(([v, c]) => { const o = B.opts[+c]; if (!o) return; if (o.tr) { if (!B.lucky.includes(v)) addPts(v, 2, "found the truth 🤥") } else o.by.forEach(a => addPts(a, 1, "fooled " + nm(v) + " 🤥")) });
    B.lucky.forEach(id => addPts(id, 2, "knew the real answer 🤯"));
    B.phase = "reveal"; H.timer.run = false; ding(); pushAll(true); render();
  },
  /* 🎁 gift */
  giftGo(id) { const p = P_(id); if (!p) return; const G = H.gift; G.used = G.used || []; let pool = GIFTS.filter(g => !G.used.includes(g[1])); if (!pool.length) { G.used = []; pool = GIFTS } const g = pick(pool); G.used.push(g[1]);
    G.n++; G.who = id; G.gift = g; G.phase = "open"; G.pts = null; H.votes["gift" + G.n] = {}; setT(GIFTT[p.level] + 5, true); pushAll(true); render() },
  giftRandom() { const left = H.players.filter(p => !H.gift.done.includes(p.id)); if (!left.length) return toast("Everybody has opened a gift! 🎉"); HA.giftGo(pick(left).id) },
  giftRate() { const G = H.gift; if (G.phase !== "open") return; G.phase = "rate"; H.timer.run = false; H.timer.left = 0; pushAll(true); render() },
  giftFinal() { const G = H.gift; if (G.phase !== "rate") return; const vs = Object.values(H.votes["gift" + G.n] || {}).map(Number); const avg = vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 2;
    G.pts = Math.max(1, Math.round(avg)); addPts(G.who, G.pts, "fake smile 🎁 (" + avg.toFixed(1) + "/3)"); G.phase = "done"; if (!G.done.includes(G.who)) G.done.push(G.who); fanfareSoon(); pushAll(true); render() },
  /* 🗣️ speed chat */
  chatNew() {
    const C = H.chat; const ids = H.players.map(p => p.id); if (ids.length < 2) return toast("Need at least 2 players");
    C.order = (C.order || []).filter(id => P_(id)); ids.forEach(id => { if (!C.order.includes(id)) C.order.push(id) }); if (C.round === 0) C.order = shuffle(C.order);
    const a = C.order.slice(); if (a.length % 2) a.push(null); const n = a.length, r = C.round % Math.max(1, n - 1);
    const rest = a.slice(1), rot = [a[0]].concat(rest.slice(rest.length - r), rest.slice(0, rest.length - r));
    let pairs = []; for (let i = 0; i < n / 2; i++) pairs.push([rot[i], rot[n - 1 - i]]);
    const lone = pairs.find(x => x.includes(null)); pairs = pairs.filter(x => !x.includes(null)); if (lone) { const solo = lone.find(x => x); if (pairs.length) pairs[0].push(solo); else pairs = [[solo]] }
    C.round++; C.pairs = pairs; C.words = {}; C.opts = {}; C.target = {}; C.used = C.used || {};
    ids.forEach(id => { const p = P_(id); const used = C.used[id] || []; let pool = SECRET[p.level].filter(w => !used.includes(w)); if (!pool.length) pool = SECRET[p.level]; const w = pick(pool); C.words[id] = w; C.used[id] = used.concat(w) });
    pairs.forEach(g => g.forEach((id, k) => { if (g.length < 2) return; const t = g[(k + 1) % g.length]; C.target[id] = t; const tl = P_(t).level; C.opts[id] = shuffle([C.words[t]].concat(shuffle(SECRET[tl].filter(w => w !== C.words[t])).slice(0, 2))) }));
    C.phase = "talk"; C.res = null; H.votes["cg" + C.round] = {}; setT(150, true); ids.forEach(sendPriv); pushAll(true); render();
  },
  chatGuess() { const C = H.chat; if (C.phase !== "talk") return; C.phase = "guess"; H.timer.run = false; H.timer.left = 0; pushAll(true); render() },
  chatReveal() { const C = H.chat; if (C.phase !== "guess") return; const v = H.votes["cg" + C.round] || {}; C.res = [];
    Object.entries(C.target).forEach(([g, t]) => { const ok = v[g] != null && C.opts[g][+v[g]] === C.words[t]; if (ok) addPts(g, 2, "caught " + nm(t) + "'s secret word 🗣️"); else addPts(t, 1, "sneaky secret word 🗣️"); C.res.push({ g, t, w: C.words[t], ok, guess: v[g] != null ? C.opts[g][+v[g]] : null }) });
    C.phase = "reveal"; ding(); pushAll(true); render() },
  /* 🎭 improv */
  sceneNew() {
    const S = H.scene; if (H.players.length < 2) return toast("Need at least 2 players");
    let left = shuffle(H.players.filter(p => !S.done.includes(p.id)));
    if (!left.length) { S.done = []; left = shuffle(H.players.slice()) }
    let actors;
    if (left.length === 3) actors = left;
    else if (left.length === 1) actors = [left[0], pick(H.players.filter(p => p.id !== left[0].id))];
    else { const o = { a: 0, i: 1, b: 2 }; left.sort((x, y) => o[x.level] - o[y.level]); actors = [left[0], left[left.length - 1]] }
    const rs = shuffle(ROLES); S.n++; S.actors = actors.map(p => p.id); S.roles = {}; S.lines = {}; actors.forEach((p, k) => { S.roles[p.id] = rs[k]; S.lines[p.id] = pick(SCENE_LINE[p.level]) });
    S.place = pick(PLACES); S.problem = pick(PROBLEMS); S.phase = "prep"; S.pts = null; H.votes["sc" + S.n] = {}; setT(60, true); S.actors.forEach(sendPriv); pushAll(true); render();
  },
  sceneAct() { const S = H.scene; if (S.phase !== "prep") return; S.phase = "act"; setT(90, true); beep(1); pushAll(true); render() },
  sceneRate() { const S = H.scene; if (S.phase !== "act" && S.phase !== "prep") return; S.phase = "rate"; H.timer.run = false; H.timer.left = 0; pushAll(true); render() },
  sceneFinal() { const S = H.scene; if (S.phase !== "rate") return; const vs = Object.values(H.votes["sc" + S.n] || {}).map(Number); const avg = vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 2;
    S.pts = Math.max(1, Math.round(avg)); S.actors.forEach(id => { addPts(id, S.pts, "improv 🎭 (" + avg.toFixed(1) + "/3)"); if (!S.done.includes(id)) S.done.push(id) }); S.phase = "done"; fanfareSoon(); pushAll(true); render() },
  /* 🏆 end */
  mvpReveal() { const t = tally("mvp"); const top = Object.entries(t).sort((a, b) => b[1] - a[1]); const win = top.length ? top.filter(x => x[1] === top[0][1]).map(x => x[0]) : []; H.mvp.win = win; H.mvp.tally = t; H.mvp.phase = "reveal"; win.forEach(id => addPts(id, 3, "MVP ⭐")); pushAll(true); render() },
  mvpReopen() { sure("Reopen the MVP vote? The +3 will be removed.", () => { (H.mvp.win || []).forEach(id => addPts(id, -3, "MVP vote reopened")); H.mvp = { phase: "vote" }; H.votes.mvp = {}; pushAll(); render() }, "Reopen") },
  podium(v) { H.podium = v ? Date.now() : 0; if (v) fanfare(); pushAll(true); render() },
  /* general */
  sc(id, d) { const p = P_(id); if (!p) return; addPts(id, d, d > 0 ? "bonus from the host" : "host correction"); pushAll(); render(); toast(`${d > 0 ? "+" : ""}${d} ${p.name}`) },
  pen(id) { penFor(id, null); H.penN[id] = (H.penN[id] || 0) + 1; pushAll(true); render(); toast("😈 Sent to " + nm(id)) },
  penClear() { H.pen = null; pushAll(); render() },
  misOk(from, ok) { misResolve(from, ok) },
  lv(id) { const p = P_(id); const o = ["b", "i", "a"]; p.level = o[(o.indexOf(p.level) + 1) % 3]; pushAll(); render() },
  rename(id) { const p = P_(id); ask("Name", v => { if (v && v.trim()) { p.name = v.trim().slice(0, 18); pushAll(); render() } }, "", p.name) },
  kick(id) { sure("Remove " + nm(id) + "?", () => { H.players = H.players.filter(p => p.id !== id); pushAll(); render() }, "Remove") },
  ann() { ask("Message for everyone's screen", v => { H.ann = (v || "").trim().slice(0, 140); pushAll(); render() }, "e.g. 5 more minutes!", H.ann) },
  annClear() { H.ann = ""; pushAll(); render() },
  resetScores() { sure("Reset all scores?", () => { H.players.forEach(p => p.score = 0); H.log = []; H.pf = []; pushAll(); render() }, "Reset") },
  end() { sure("End session? Every phone is disconnected and the room is wiped.", () => { pub("s", "", true); (H.players || []).forEach(p => pub("p/" + p.id, "", true)); setTimeout(() => { L = {}; save(); location.href = location.pathname }, 700) }, "End session") },
  addManual() { ask("Player name", v => { if (!v || !v.trim()) return; H.players.push({ id: "m_" + uid(), name: v.trim().slice(0, 18), level: "b", score: 0 }); pushAll(); render() }, "Name") },
  tab(k) { H.tab = k; save(); render(); window.scrollTo(0, 0) }
};
window.HA = HA; window.hT = hT;
function stopScore() {
  const St = H.stop, Lt = (St.letter || "").toLowerCase(), cell = {}, pts = {}; const ids = Object.keys(St.subs || {});
  const ok = (id, k) => { const n = norm((St.subs[id] || [])[k]); return n.length >= 2 && n[0] === Lt && !St.rej[id + "|" + k] ? n : "" };
  STOP_CATS.forEach((c, k) => { const cnt = {}; ids.forEach(id => { const n = ok(id, k); if (n) cnt[n] = (cnt[n] || 0) + 1 });
    ids.forEach(id => { const n = ok(id, k); const v = n ? (cnt[n] > 1 ? 1 : 2) : 0; cell[id + "|" + k] = v; pts[id] = (pts[id] || 0) + v }) });
  return { cell, pts };
}
function speak(txt) {
  try { const S = window.speechSynthesis; if (!S) return toast("This phone can't speak 😕"); S.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "en-US"; u.rate = .8;
    const vs = S.getVoices(); const v = vs.find(x => /^en[-_]US/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)); if (v) u.voice = v; S.speak(u) } catch (e) { toast("Voice error") }
}
try { window.speechSynthesis && speechSynthesis.getVoices() } catch (e) {}
function fanfareSoon() { setTimeout(() => tone(784, .15, 0, "triangle", .2) || tone(1047, .3, .14, "triangle", .2), 50) }
function penFor(id, why) {
  const p = P_(id); if (!p) return; H.penUsed = H.penUsed || [];
  let pool = PEN[p.level].filter(x => !H.penUsed.includes(x)); if (!pool.length) { H.penUsed = H.penUsed.filter(x => !PEN[p.level].includes(x)); pool = PEN[p.level] }
  const txt = pick(pool); H.penUsed.push(txt); const at = Date.now();
  H.pen = { id, name: p.name, txt, at, why: why || "" }; H.privPen[id] = { txt, at, why: why || "" }; sendPriv(id);
}
function awards() {
  const by = a => { const t = {}; H.log.filter(x => x.a === a).forEach(x => { t[x.id] = (t[x.id] || 0) + x.d }); return t };
  const top = t => { const r = Object.entries(t).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); return r.length ? r.filter(x => x[1] === r[0][1]).map(x => x[0]) : [] };
  const misC = {}; H.mis.done.forEach(x => { misC[x.by] = (misC[x.by] || 0) + 1 });
  return [["💣", "Bomb Survivor", top(by("bomb"))], ["🎵", "Music Master", top(by("tune"))], ["🤥", "Master Liar", top(by("bl"))], ["😀", "Movie Buff", top(by("emo"))], ["🔊", "Spelling Champ", top(by("spell"))], ["✋", "Stop Master", top(by("stop"))], ["🎁", "Best Fake Smile", top(by("gift"))], ["🗣️", "Secret Word Ninja", top(by("chat"))], ["🕵️", "Secret Agent", top(misC)], ["😈", "Spanish Criminal", top(H.penN || {})]]
    .filter(x => x[2].length && x[2].length <= 3).map(x => ({ e: x[0], n: x[1], w: x[2] }));
}

/* ---------- host views ---------- */
function hostApp() {
  const tab = H.tab || "run";
  const body = { run: hRun, me: hMe, players: hPlayers, tools: hTools }[tab]();
  const np = Object.keys(H.mis.pend).length;
  return `${topBar(`<span id="dot" class="dot ${online ? "ok" : "off"}"></span><button class="chip" onclick="HA.tab('tools')">🔑 ${esc(L.room)}</button>`)}<div class="wrap">${body}</div><button class="penfab" onclick="penSheet()" aria-label="Penalty">😈</button>${nav([["run", "🎬", "Run"], ["me", "🎮", "I play"], ["players", "🏆", "Scores" + (np ? " · 🕵️" + np : "")], ["tools", "🧰", "Tools"]], tab, "HA.tab")}`;
}
function hRun() {
  const i = AGI(H.act), a = AG[i]; const ap = actPts(a.id);
  return `<div class="agenda">${AG.map((x, k) => `<button class="${k === i ? "on" : ""} ${k < i ? "done" : ""}" onclick="HA.go(${k})"><small>${x.at} · ${x.min}′</small><span>${x.e} ${esc(x.n)}</span></button>`).join("")}</div>
${H.ann ? `<div class="annb">📣 ${esc(H.ann)} <button class="chip" onclick="HA.annClear()">Hide</button></div>` : ""}
<div class="card hero"><div class="kicker" style="color:#fff">${a.at} · ${a.min} min · LIVE on ${H.players.length} phones</div><h2 style="font-size:34px">${a.e} ${esc(a.n)}</h2>
${SCORED.includes(a.id) ? `<div class="ptschip ${ap ? "ok" : "no"}">${ap ? `🏅 ${ap} points given here` : "⚠️ No points given here yet"}</div>` : ""}</div>
<div class="say">“${esc(a.say)}”</div>
${a.t || ["yn", "bl", "gift", "chat", "scene", "emo", "spell", "stop"].includes(a.id) || (a.id === "tune" && H.tune.phase === "listen") ? timerBox(timerPresets(a.id), true) : ""}
${hostCtl(a.id)}
<details class="card"><summary><b>Step by step</b> <span class="muted small">· ${esc(a.pts)}</span></summary><ol class="steps">${a.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></details>
${pfCard(H.pf)}
<div class="row"><button class="btn alt" onclick="HA.go(${i - 1})" ${i === 0 ? "disabled style='opacity:.4'" : ""}>← Back</button><button class="btn" onclick="HA.go(${i + 1})" ${i === AG.length - 1 ? "disabled style='opacity:.4'" : ""}>Next →</button></div>`;
}
function timerPresets(id) { return { emo: [15, 20, 30], spell: [30, 40, 60], stop: [60, 90, 120], tune: [20, 30, 45], join: [180, 300], yn: [30, 45, 60], bl: [60, 90], brk: [300, 600], gift: [30, 45, 60], chat: [120, 150, 180], scene: [60, 90], end: [60] }[id] }
function pfCard(pf) { if (!pf || !pf.length) return ""; return `<div class="card"><div class="kicker">Latest points</div>${pf.slice(0, 5).map(x => `<div class="pfr"><b class="${x.d > 0 ? "pos" : "neg"}">${x.d > 0 ? "+" : ""}${x.d}</b><span><b>${esc(x.n)}</b> · ${esc(x.w)}</span></div>`).join("")}</div>` }
/* when the host also plays, answers stay hidden on the host screen unless they tap Peek */
const spoil = () => !L.me || !!H.peek;
const peekBtn = () => L.me ? `<button class="btn sm alt" style="width:100%;margin-top:8px" onclick="H.peek=!H.peek;save();render()">${H.peek ? "🙈 Hide answers again" : "👀 Peek answers (you’re playing!)"}</button>` : "";
function playerPicker(fn, sel, filt, src) {
  const ps = (src || H.players).filter(filt || (() => true));
  if (!ps.length) return `<p class="muted">No players.</p>`;
  return `<div class="pgrid">${ps.map(p => `<button class="pbtn ${sel && sel(p) ? "on" : ""}" onclick="${fn}('${p.id}')">${esc(p.name)}<br>${lvTag(p.level)}</button>`).join("")}</div>`;
}
function voteBar(n, of) { return `<div class="pts" style="color:var(--sky);background:rgba(111,211,255,.12)">🗳️ ${n} / ${of} voted</div>` }
function tallyList(t) { const rows = Object.entries(t || {}).sort((a, b) => b[1] - a[1]); if (!rows.length) return `<p class="muted">No votes.</p>`; const max = rows[0][1]; return rows.map(([id, c]) => `<div class="mvp"><span style="min-width:96px;font-weight:700">${esc(nm(id))}</span><div class="bar"><i style="width:${c / max * 100}%"></i></div><b>${c}</b></div>`).join("") }
function hostCtl(id) {
  const ph = phoneIds().length;
  if (id === "join") {
    const url = joinUrl();
    return `<div class="card center"><div class="kicker">Scan to join · code</div><div class="big" style="font-size:56px;color:var(--lime);letter-spacing:.08em">${esc(L.room)}</div><div class="qr">${qrSvg(url)}</div><p class="small muted" style="word-break:break-all">${esc(url)}</p><div class="row"><button class="btn sm alt" onclick="copyLink()">Copy link</button><button class="btn sm sky" onclick="copyLink(1)">📺 TV link</button></div></div>
<div class="card"><div class="kicker">In the room · ${H.players.length}</div>${H.players.length ? H.players.map(p => `<div class="mvp"><span style="flex:1;font-weight:700">${esc(p.name)}</span>${lvTag(p.level)}</div>`).join("") : `<p class="muted">Waiting for players…</p>`}</div>`;
  }
  if (id === "bomb") {
    const B = H.bomb;
    let h = `<div class="card"><div class="row"><div style="flex:none"><div class="kicker">Round</div><div class="big" style="font-size:40px">${B.round || "–"}</div></div><button class="btn coral" style="flex:1" onclick="HA.bombStart()" ${B.phase === "live" ? "disabled style='opacity:.4'" : ""}>💣 ${B.round ? "Next round" : "Start round"}</button></div>`;
    if (B.phase === "live") { const hp = P_(B.holder); h += `<div class="hr"></div><div class="bombbox"><div class="bombe">💣</div><div><div class="kicker">With</div><div style="font-family:var(--fd);font-weight:800;font-size:28px">${esc(nm(B.holder))}</div><div class="small muted">${hp ? esc(BOMB[B.cat][["b", "i", "a"].indexOf(hp.level)]) : ""} · ${B.passes} passes</div></div></div>
<div class="kicker" style="margin-top:12px">Category · all levels</div>${BOMB[B.cat].map((c, k) => `<div class="phr">${lvTag("bia"[k])} ${esc(c)}</div>`).join("")}
<div class="kicker" style="margin-top:12px">Pass for them (no phone?)</div>${playerPicker("hPass", null, p => p.id !== B.holder)}<div style="height:10px"></div><button class="btn sm alt" onclick="HA.bombBoom()">💥 Explode now</button>` }
    if (B.phase === "boom") h += `<div class="hr"></div><div class="center"><div style="font-size:64px">💥</div><div class="big" style="font-size:34px;color:var(--coral)">${esc(nm(B.boomId))}</div><p class="muted">exploded · everybody else +1 · penalty sent 😈<br>${esc(nm(B.boomId))} starts the next round.</p></div>`;
    if (B.phase === "idle") h += `<p class="muted" style="margin:10px 0 0">Each round: random fuse of 20–45 seconds. Nobody knows when.</p>`;
    return h + `</div>`;
  }
  if (id === "yn") {
    const Y = H.yn;
    let h = `<div class="card"><div class="row" style="margin-bottom:10px"><div class="kicker" style="margin:0">Hot seat · ${Y.done.length}/${H.players.length} done</div><button class="btn sm sky" style="flex:none" onclick="HA.ynRandom()">🎲 Random</button></div>${playerPicker("HA.ynSeat", p => p.id === Y.seat)}
<p class="small muted">${H.players.map(p => `${Y.done.includes(p.id) ? "✅" : "⏳"} ${esc(p.name)}`).join(" · ")}</p>`;
    if (Y.seat) {
      h += `<div class="hr"></div><div class="center"><div class="kicker">In the hot seat · ${Y.sec}s</div><div class="big" style="font-size:38px;color:var(--lime)">${esc(nm(Y.seat))}</div></div>`;
      if (Y.phase === "ready") h += `<div style="height:10px"></div><button class="btn" onclick="HA.ynGo()">▶️ Start questions</button>`;
      if (Y.phase === "live") h += Y.claim ? `<div class="annb" style="background:var(--coral);color:#fff">🚨 ${esc(nm(Y.claim))} says CAUGHT! <button class="chip" onclick="HA.ynConfirm()">✅ Yes (+2)</button><button class="chip" onclick="HA.ynReject()">❌ No</button></div>` : `<p class="center muted">Listening… CAUGHT claims appear here.</p><details><summary class="small muted">Caught by someone without phone?</summary>${playerPicker("HA.ynConfirm", null, p => p.id !== Y.seat)}</details><div style="height:8px"></div><button class="btn sm alt" onclick="HA.ynSurvive()">⏹ End now: survived (+3)</button>`;
      if (Y.phase === "caught") h += `<div class="annb" style="background:rgba(255,107,87,.2)">🙊 Caught by <b>${esc(nm(Y.catcher))}</b> · +2</div><button class="btn sky" onclick="HA.ynRandom()">Next person 🎲</button>`;
      if (Y.phase === "survived") h += `<div class="annb" style="background:rgba(75,227,160,.2)">🛡️ Survived! <b>${esc(nm(Y.seat))}</b> +3</div><button class="btn sky" onclick="HA.ynRandom()">Next person 🎲</button>`;
    }
    return h + `</div>`;
  }
  if (id === "emo") {
    const E = H.emo, need = phoneIds();
    let h = `<div class="card"><button class="btn" onclick="HA.emoNew()" ${E.phase === "q" ? "disabled style='opacity:.4'" : ""}>😀 ${E.n ? "Next movie" : "First movie"}</button></div>`;
    if (!E.n) return h;
    h += `<div class="card"><div class="kicker">Movie ${E.n}</div><div class="emobig">${EMOJI[E.qi][0]}</div>${spoil() || E.phase === "reveal" ? `<p class="small" style="margin:6px 0 0">🔒 Answer: <b>${esc(EMOJI[E.qi][1])}</b></p>` : `<p class="small muted">🙈 Answer hidden: you're playing too.</p>`}`;
    if (E.phase === "q") h += `<div class="hr"></div>` + voteBar(need.filter(x => E.ans[x]).length, need.length).replace("voted", "answered") + `<p class="small muted">${H.players.filter(p => need.includes(p.id)).map(p => `${E.ans[p.id] ? (spoil() ? (E.ans[p.id].c === E.ok ? "✅" : "❌") : "🔒") : "🤔"} ${esc(p.name)}`).join(" · ")}</p><button class="btn coral" onclick="HA.emoReveal()">Reveal now</button>${peekBtn()}`;
    if (E.phase === "reveal") h += `<div class="hr"></div>${tuneRes(E.res)}${tuneSpotHtml(E, true, "HA.emoSpot")}`;
    return h + `</div>`;
  }
  if (id === "spell") {
    const S = H.spell, need = phoneIds(), w = S.n ? SPELL[S.lv][S.wi] : null;
    let h = `<div class="card"><div class="kicker">${S.n ? "Next word" : "First word"}</div><div class="row">${["b", "i", "a"].map(l => `<button class="btn ${l === "b" ? "" : l === "i" ? "sky" : "coral"}" style="padding:0 8px;font-size:16px" onclick="HA.spellNew('${l}')" ${S.phase === "listen" ? "disabled style='opacity:.4'" : ""}>${SPELL_LV[l]}</button>`).join("")}</div></div>`;
    if (!w) return h + `<p class="small muted">Your phone speaks through the speaker. Turn the volume up 🔊</p>`;
    h += `<div class="card"><div class="kicker">Word ${S.n} · ${SPELL_LV[S.lv]}</div>${spoil() || S.phase === "reveal" ? `<div style="font-family:var(--fd);font-weight:800;font-size:30px">${esc(w[0])}</div><div class="muted small">“${esc(w[1])}”</div>` : `<p class="small muted">🙈 Word hidden: you're playing too.</p>`}`;
    if (S.phase !== "reveal") h += `<div style="height:10px"></div><button class="btn" style="min-height:76px;font-size:24px" onclick="HA.spellSay()">🔊 ${S.phase === "ready" ? "Say it!" : "Say it again"}</button>`;
    if (S.phase === "listen") h += `<div class="hr"></div>` + voteBar(need.filter(x => S.ans[x]).length, need.length).replace("voted", "answered") + `<p class="small muted">${H.players.filter(p => need.includes(p.id)).map(p => `${S.ans[p.id] ? "✍️✅" : "👂"} ${esc(p.name)}`).join(" · ")}</p><button class="btn coral" onclick="HA.spellReveal()">Reveal now</button>${peekBtn()}`;
    if (S.phase === "reveal") h += `<div class="hr"></div>${spellTable(H.players, S.ans, w[0], S.res)}`;
    return h + `</div>`;
  }
  if (id === "stop") {
    const St = H.stop;
    let h = `<div class="card"><button class="btn" onclick="HA.stopNew()" ${St.phase === "write" || St.phase === "closing" ? "disabled style='opacity:.4'" : ""}>✋ ${St.n ? "New letter" : "First letter"}</button>${St.phase === "review" ? `<p class="small muted center" style="margin:8px 0 0">New letter also gives this round's points.</p>` : ""}</div>`;
    if (!St.n) return h;
    h += `<div class="card"><div class="row"><div class="stopL">${esc(St.letter)}</div><div style="flex:1"><div class="kicker">Round ${St.n}</div><div style="font-weight:700">${St.phase === "write" ? "Writing…" : St.phase === "closing" ? "✋ STOP" + (St.stopBy ? " by " + esc(nm(St.stopBy)) : "") + "! 5 seconds…" : St.phase === "review" ? "Check the words 👇" : "✅ Points given"}</div></div></div>`;
    if (St.phase === "write") h += `<div class="hr"></div><p class="small muted">${H.players.map(p => { const f = (St.subs[p.id] || []).filter(x => x).length; return `${f === 5 ? "✅" : "✍️"} ${esc(p.name)} ${f}/5` }).join(" · ")}</p><button class="btn sm alt" style="width:100%" onclick="HA.stopNow()">✋ Stop now (time's up)</button>`;
    if (St.phase === "review" || St.phase === "done") h += `<div class="hr"></div>${stopTable(St.subs, St.rej, stopScore(), St.phase === "review")}` + (St.phase === "review" ? `<button class="btn" onclick="HA.stopGive()">✅ Give points</button>` : "");
    return h + `</div>`;
  }
  if (id === "tune") {
    const T = H.tune, song = T.n ? TUNES[T.pack][T.si] : null, q = song ? encodeURIComponent(song[0] + " " + song[1]) : "", need = tuneNeed();
    let h = `<div class="card"><div class="kicker">${T.n ? "Next song" : "First song"}</div><div class="row"><button class="btn" onclick="HA.tuneNew('x')" ${T.phase === "listen" ? "disabled style='opacity:.4'" : ""}>🎄 Christmas</button><button class="btn sky" onclick="HA.tuneNew('p')" ${T.phase === "listen" ? "disabled style='opacity:.4'" : ""}>🎧 Pop</button></div></div>`;
    if (!song) return h + `<p class="small muted">${TUNES.x.length} Christmas songs + ${TUNES.p.length} pop hits. Play 4–5 of each.</p>`;
    h += `<div class="card"><div class="kicker">Song ${T.n} · ${TUNE_PACK[T.pack]} · 🔒 only you see this${L.me ? " · you’re the DJ 🎧" : ""}</div><div style="font-family:var(--fd);font-weight:800;font-size:26px;line-height:1.1">${esc(song[0])}</div><div class="muted">${esc(song[1])}</div>`;
    if (T.phase === "ready" || T.phase === "listen") h += `<div class="row" style="margin-top:12px"><a class="btn coral" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener" onclick="HA.tunePlay()">▶ YouTube</a><a class="btn" style="background:#1DB954;color:#04150a" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener" onclick="HA.tunePlay()">▶ Spotify</a></div><p class="small muted" style="margin:8px 0 0">Opens the song. Play it on the speaker and come back. Phones show the options after ${TUNE_DELAY} s.</p>`;
    if (T.phase === "ready") h += `<div style="height:8px"></div><button class="btn sm alt" style="width:100%" onclick="HA.tunePlay()">🎶 It's already playing → start</button>`;
    if (T.phase === "listen") h += `<div class="hr"></div>` + voteBar(need.filter(x => T.ans[x]).length, need.length).replace("voted", "answered") + `<p class="small muted">${H.players.filter(p => need.includes(p.id)).map(p => `${T.ans[p.id] ? (T.ans[p.id].c === T.ok ? "✅" : "❌") : "🎧"} ${esc(p.name)}`).join(" · ")}</p><button class="btn coral" onclick="HA.tuneReveal()">Reveal now</button><p class="small muted center">Reveals by itself when everybody has answered.</p>`;
    if (T.phase === "reveal") h += `<div class="hr"></div>${tuneRes(T.res)}${tuneSpotHtml(T, true)}`;
    if (T.phase === "ready" || T.phase === "listen") h += `<div style="height:8px"></div><button class="btn sm alt" style="width:100%" onclick="HA.tuneNew('${T.pack}')">↻ Can't find it? Other song</button>`;
    return h + `</div>`;
  }
  if (id === "bl") {
    const B = H.bl, q = B.qi != null && B.qi >= 0 ? BLUFF[B.qi] : null, subs = B.subs || {};
    let h = `<div class="card">`;
    if (q && B.phase !== "idle") h += `<div class="kicker">Fact #${B.n}</div><div class="prompt" style="min-height:120px;font-size:clamp(22px,6.4vw,30px)">${q[0]} ${esc(q[1])}</div>${spoil() ? `<p class="small" style="margin:8px 0 0">🔒 Truth (only you): <b>${esc(q[2])}</b></p>` : `<p class="small muted" style="margin:8px 0 0">🙈 Answer hidden: you’re playing too.</p>`}<div class="hr"></div>`;
    if (B.phase === "write") h += `<div class="kicker">Answers · ${Object.keys(subs).length}/${ph}</div><p class="small muted">${H.players.filter(p => !p.id.startsWith("m_")).map(p => `${subs[p.id] ? "✅" : "✍️"} ${esc(p.name)}`).join(" · ")}</p><button class="btn sky" onclick="HA.blVote()">🗳️ Show answers & vote</button><p class="small muted center">Starts by itself when everybody has written.</p>`;
    if (B.phase === "vote") h += voteBar(vc("bl" + B.n), ph) + B.opts.map((o, k) => `<div class="phr">${"ABCDEFGHIJ"[k]}. ${esc(o.t)} ${!spoil() ? "" : o.tr ? "<small>✅ the truth (only you see this)</small>" : `<small>by ${o.by.map(nm).map(esc).join(", ")}</small>`}</div>`).join("") + `<button class="btn coral" onclick="HA.blReveal()">Reveal now</button><p class="small muted center">Reveals by itself when everybody has voted.</p>${peekBtn()}`;
    if (B.phase === "reveal") { const t = tally("bl" + B.n); h += B.opts.map((o, k) => `<div class="phr ${o.tr ? "truth" : ""}">${"ABCDEFGHIJ"[k]}. ${esc(o.t)} ${o.tr ? "✅" : ""}<small>${o.tr ? "THE TRUTH" : "by " + o.by.map(nm).map(esc).join(", ")} · ${t[k] || 0} votes</small></div>`).join("") + ((B.lucky || []).length ? `<p class="small">🤯 Knew it: ${B.lucky.map(nm).map(esc).join(", ")} (+2)</p>` : "") }
    if (B.phase !== "write" && B.phase !== "vote") h += `<button class="btn" onclick="HA.blNew()">${B.n ? "Next fact →" : "🤥 First fact"}</button>`;
    if (B.phase === "write") h += `<div style="height:8px"></div><button class="btn sm alt" onclick="HA.blSkip()">Skip this fact ↻</button>${peekBtn()}`;
    return h + `</div>`;
  }
  if (id === "brk") return `<div class="card"><div class="kicker">🕵️ Missions completed tonight · ${H.mis.done.length}</div>${H.mis.done.slice(-6).map(x => `<div class="small" style="padding:4px 0">✅ <b>${esc(nm(x.by))}</b> with ${esc(nm(x.to))}</div>`).join("") || '<p class="muted">None yet. Remind them!</p>'}</div>`;
  if (id === "gift") {
    const G = H.gift; let h = `<div class="card"><div class="row" style="margin-bottom:10px"><div class="kicker" style="margin:0">Who opens a gift? · ${G.done.length}/${H.players.length}</div><button class="btn sm sky" style="flex:none" onclick="HA.giftRandom()">🎲 Random</button></div>${playerPicker("HA.giftGo", p => p.id === G.who)}`;
    if (G.who && G.phase !== "idle") {
      h += `<div class="hr"></div><div class="center"><div style="font-size:60px">${G.gift[0]}</div><div style="font-family:var(--fd);font-weight:800;font-size:24px">${esc(G.gift[1])}</div><p class="muted" style="margin:6px 0">for <b>${esc(nm(G.who))}</b></p></div>`;
      if (G.phase === "open") h += `<button class="btn sky" onclick="HA.giftRate()">👏 Stop & rate now</button><p class="small muted center">Rating opens by itself when the timer ends.</p>`;
      if (G.phase === "rate") h += voteBar(vc("gift" + G.n), ph - (G.who.startsWith("m_") ? 0 : 1)) + `<div style="height:8px"></div><button class="btn coral" onclick="HA.giftFinal()">Give points now</button>`;
      if (G.phase === "done") h += `<div class="annb" style="background:rgba(212,255,63,.15)">🎁 ${esc(nm(G.who))} +${G.pts} <button class="chip" onclick="HA.giftRandom()">Next 🎲</button></div>`;
    }
    return h + `</div>`;
  }
  if (id === "chat") {
    const C = H.chat; let h = `<div class="card"><div class="row"><div style="flex:none"><div class="kicker">Round</div><div class="big" style="font-size:40px">${C.round || "–"}</div></div><button class="btn" style="flex:1" onclick="HA.chatNew()" ${C.phase === "talk" || C.phase === "guess" ? "disabled style='opacity:.4'" : ""}>🔀 ${C.round ? "New partners" : "Make pairs"}</button></div>`;
    if (C.pairs && C.phase !== "idle") h += `<div class="hr"></div><div class="kicker">${C.phase === "talk" ? "Talking" : C.phase === "guess" ? "Guessing · " + vc("cg" + C.round) + "/" + Object.keys(C.target).filter(x => !x.startsWith("m_")).length : "Results"}</div>${C.pairs.map(g => `<div class="phr">${g.map(id => esc(nm(id)) + (C.phase !== "reveal" && spoil() ? ` <small style="display:inline">· ${esc(C.words[id])}</small>` : "")).join(" ⇄ ")}</div>`).join("")}`;
    if (C.phase === "talk") h += `<button class="btn sky" onclick="HA.chatGuess()">⏰ Time! Guess now</button>${peekBtn()}`;
    if (C.phase === "guess") h += `<button class="btn coral" onclick="HA.chatReveal()">Reveal now</button><p class="small muted center">Reveals by itself when everybody has guessed.</p>`;
    if (C.phase === "reveal") h += chatRes(C.res);
    return h + `</div>`;
  }
  if (id === "scene") {
    const S = H.scene; let h = `<div class="card"><div class="row"><div style="flex:none"><div class="kicker">Scene</div><div class="big" style="font-size:40px">${S.n || "–"}</div></div><button class="btn" style="flex:1" onclick="HA.sceneNew()" ${["prep", "act", "rate"].includes(S.phase) ? "disabled style='opacity:.4'" : ""}>🎬 New scene</button></div>
<p class="small muted">${H.players.map(p => `${S.done.includes(p.id) ? "✅" : "⏳"} ${esc(p.name)}`).join(" · ")}</p>`;
    if (S.n && S.phase !== "idle") {
      h += `<div class="hr"></div>${sceneCard(S, true)}`;
      if (S.phase === "prep") h += `<button class="btn" onclick="HA.sceneAct()">🎬 Action! (skip prep)</button>`;
      if (S.phase === "act") h += `<button class="btn sky" onclick="HA.sceneRate()">👏 Cut! Rate now</button>`;
      if (S.phase === "rate") h += voteBar(vc("sc" + S.n), phoneIds().filter(x => !S.actors.includes(x)).length) + `<div style="height:8px"></div><button class="btn coral" onclick="HA.sceneFinal()">Give points now</button>`;
      if (S.phase === "done") h += `<div class="annb" style="background:rgba(212,255,63,.15)">🎭 +${S.pts} each</div>`;
    }
    return h + `</div>`;
  }
  if (id === "end") {
    const M = H.mvp;
    return `${misReport(H.mis.done, nm)}
<div class="card">${M.phase === "vote" ? voteBar(vc("mvp"), ph) + `<div style="height:10px"></div><button class="btn coral" onclick="HA.mvpReveal()">⭐ Reveal MVP (+3)</button>` : `<div class="center"><div class="kicker">MVP</div><div class="big" style="font-size:42px;color:var(--sun)">⭐ ${esc((M.win || []).map(nm).join(" & ") || "—")}</div></div>${tallyList(M.tally)}<div style="height:10px"></div><button class="btn sm alt" onclick="HA.mvpReopen()">Reopen vote</button>`}</div>
<div class="card center"><div class="kicker">The big finale</div>${H.podium ? `<p style="font-weight:700">🏆 Podium is showing on every screen.</p><button class="btn sm alt" onclick="HA.podium(0)">Hide podium</button>` : `<button class="btn" style="min-height:70px;font-size:22px" onclick="HA.podium(1)">🏆 Show podium & winner</button>`}</div>
${awardsCard(awards(), nm)}${rankHtml(H.players, true)}`;
  }
  return "";
}
window.hPass = to => { if (H.bomb.phase === "live") bombPass(H.bomb.holder, to, true) };
function bombPass(id, to, force) {
  const B = H.bomb; if (B.phase !== "live" || B.holder !== id || to === id || !P_(to)) return;
  if (!force && to === B.from && H.players.length > 2) return;
  B.from = id; B.holder = to; B.passes = (B.passes || 0) + 1; pushAll(true); render();
}
function tuneRes(res) { return (res || []).length ? res.map((r, k) => `<div class="pfr"><b class="pos">+${r.pts}</b><span><b>${esc(nm(r.id))}</b> · ${(r.ms / 1000).toFixed(1)} s${k === 0 ? " ⚡ fastest" : ""}</span></div>`).join("") : `<p class="muted">Nobody got it! 😱</p>` }
function tuneSpotHtml(T, host, fn) {
  fn = fn || "HA.tuneSpot";
  if (!T.spot) return "";
  const me = L.me && T.spot === L.me.id && L.role !== "host";
  return `<div class="card" style="border-color:var(--pink);margin-bottom:0"><div class="kicker">🎤 Spotlight · ${esc(nm(T.spot))}${me ? " (YOU!)" : ""}</div><div class="spq">${esc(T.spotQ)}</div>
${host ? (T.spotDone ? `<p style="margin:10px 0 0;font-weight:700">${T.spotDone === "ok" ? "✅ +1 " + esc(nm(T.spot)) : "Skipped"}</p>` : `<div class="row" style="margin-top:12px"><button class="btn sm alt" onclick="${fn}(false)">Skip</button><button class="btn sm" onclick="${fn}(true)">✅ Answered +1</button></div>`) : T.spotDone === "ok" ? `<p style="margin:10px 0 0;font-weight:700">✅ +1</p>` : me ? `<p style="margin:10px 0 0;font-weight:700">Answer out loud, in English! 🗣️</p>` : ""}</div>`;
}
function spellTable(players, ans, word, res) {
  const pts = {}; (res || []).forEach(r => pts[r.id] = r); const clean = a => String(a || "").toLowerCase().replace(/[^a-z]/g, "");
  return players.filter(p => ans && ans[p.id]).map(p => { const a = ans[p.id], ok = clean(a.a) === word.toLowerCase(); return `<div class="pfr"><b class="${ok ? "pos" : "neg"}">${ok ? "+" + pts[p.id].pts : "✗"}</b><span><b>${esc(p.name)}</b> · ${esc(a.a)} · ${(a.ms / 1000).toFixed(1)} s</span></div>` }).join("") || `<p class="muted">No answers.</p>`;
}
function stopTable(subs, rej, sc, host) {
  const ids = Object.keys(subs || {}); if (!ids.length) return `<p class="muted">No answers.</p>`;
  return STOP_CATS.map((c, k) => `<div class="stopcat"><small>${esc(c)}</small>${ids.map(id => { const w = (subs[id] || [])[k]; if (!w) return ""; const v = sc.cell[id + "|" + k], r = rej && rej[id + "|" + k];
    return `<button class="stopw ${r ? "rej" : v === 2 ? "u" : v === 1 ? "d" : "z"}" ${host ? `onclick="HA.stopRej('${id}',${k})"` : "disabled"}><b>${esc(w)}</b><i>${esc(nm(id))} · ${r ? "❌" : "+" + v}</i></button>` }).join("")}</div>`).join("")
    + `<div class="kicker" style="margin-top:12px">Round total</div>${ids.map(id => `<div class="pfr"><b class="pos">+${sc.pts[id] || 0}</b><span><b>${esc(nm(id))}</b></span></div>`).join("")}${host ? `<p class="small muted">Tap a word to reject it (wrong letter, Spanish, not real). Tap again to accept.</p>` : ""}`;
}
function chatRes(res) { return (res || []).map(r => `<div class="phr">${r.ok ? "✅" : "🥷"} <b>${esc(nm(r.g))}</b> ${r.ok ? "caught" : "missed"} ${esc(nm(r.t))}'s word: <b>“${esc(r.w)}”</b><small>${r.ok ? esc(nm(r.g)) + " +2" : esc(nm(r.t)) + " +1 (sneaky!)" + (r.guess ? " · guessed “" + esc(r.guess) + "”" : " · no guess")}</small></div>`).join("") }
function sceneCard(S, host) { return `<div class="scene"><div><small>📍 Place</small><b>${esc(S.place)}</b></div><div><small>⚠️ Problem</small><b>${esc(S.problem)}</b></div>${S.actors.map(id => `<div><small>🎭 ${esc(nm(id))}</small><b>${esc(S.roles[id])}</b>${host && H.scene.lines ? `<small style="margin-top:4px">secret line: “${esc(H.scene.lines[id])}”</small>` : ""}</div>`).join("")}</div>` }
function misReport(list, nmf) { return `<div class="card"><div class="kicker">🕵️ Secret missions report · ${list.length}</div>${list.map(x => `<div class="phr">${esc(x.txt)}<small>✅ ${esc(nmf(x.by))} with ${esc(nmf(x.to))} · +3</small></div>`).join("") || '<p class="muted">No missions completed… secret agents were sleeping 😴</p>'}</div>` }
function awardsCard(aw, nmf) { if (!aw || !aw.length) return ""; return `<div class="card"><div class="kicker">Awards of the night</div>${aw.map(x => `<div class="mvp"><span style="font-size:24px">${x.e}</span><span style="flex:1;font-weight:700">${esc(x.n)}</span><span style="font-weight:700;color:var(--lime);text-align:right">${esc(x.w.map(nmf).join(" & "))}</span></div>`).join("")}</div>` }
function rankHtml(ps, withBd, bdList) {
  const s = ps.slice().sort((a, b) => b.score - a.score);
  const bdOf = id => L.role === "host" ? breakdown(id) : ((bdList || []).find(x => x.id === id) || {}).b;
  return `<div class="card"><div class="kicker">Ranking</div>${s.map((p, k) => { const bd = withBd ? bdOf(p.id) : null; return `<div class="rk2"><b class="pos">${["🥇", "🥈", "🥉"][k] || k + 1}</b><div style="flex:1;min-width:0"><div style="font-weight:700">${esc(p.name)}</div>${bd ? `<div class="bdl">${Object.entries(bd).filter(x => x[1]).map(([a, v]) => `<span>${ACTN(a).split(" ")[0]} ${v}</span>`).join("")}</div>` : ""}</div><b style="font-size:22px;font-family:var(--fd)">${p.score}</b></div>` }).join("") || `<p class="muted">No players.</p>`}</div>`;
}
function hMe() {
  if (!L.me) return `<div class="card hero"><div class="kicker" style="color:#fff">Host + player</div><h2>Play too 🎮</h2><p style="margin:6px 0 0;opacity:.92">Join the games from this same phone: secret mission, bomb, votes and everything.</p></div>
<div class="card"><label class="f" style="margin-top:0">Your name</label><input class="in" id="hmName" maxlength="18" placeholder="Your name"><label class="f">Your level</label><div class="seg" id="hmLv">${["b", "i", "a"].map(l => `<button class="${l === "a" ? "on" : ""}" data-l="${l}" onclick="segPick(this)">${LV[l]}</button>`).join("")}</div><div style="height:16px"></div><button class="btn" onclick="hostJoin()">Add me as a player</button></div>`;
  P.pub = hostPublic(); P.priv = privFor(L.me.id);
  const g = P.pub, me = g.players.find(p => p.id === L.me.id);
  if (!me) return `<div class="card center"><p>You were removed from the players.</p><button class="btn" onclick="L.me=null;save();render()">Join again</button></div>`;
  L.me.level = me.level;
  return meHead(me) + `<div class="tabs" style="margin-bottom:8px">${[["now", "🎬 Live"], ["mis", "🕵️ Mission"]].map(([k, l]) => `<button class="${(P.tab || "now") === k ? "on" : ""}" onclick="PT('${k}')">${l}</button>`).join("")}</div>` + (P.tab === "mis" ? pMission(g, me) : pNow(g, me));
}
window.hostJoin = () => { const name = $("hmName").value.trim(); if (!name) return toast("Write your name"); const level = $("hmLv").querySelector(".on").dataset.l;
  L.me = { id: "host_" + uid(), name, level }; L.votes = {}; H.players.push({ id: L.me.id, name, level, score: 0 }); pushAll(); render(); toast("You're in! 🎮") };
window.penSheet = () => { mCb = null; sheet(`<h3 style="font-size:26px;margin-bottom:4px">😈 Who spoke Spanish?</h3><p class="muted" style="margin:0 0 10px">A random penalty for their level pops up on every phone.</p><div class="pgrid" style="max-height:55vh;overflow:auto">${H.players.map(p => `<button class="pbtn" onclick="mClose();HA.pen('${p.id}')">${esc(p.name)}<br>${lvTag(p.level)}</button>`).join("") || '<p class="muted">No players yet.</p>'}</div><div style="height:12px"></div><button class="btn alt" onclick="mClose()">Cancel</button>`) };
function hPlayers() {
  const pend = Object.entries(H.mis.pend);
  return `${pend.length ? `<div class="card" style="border-color:var(--sun)"><div class="kicker">🕵️ Missions waiting for confirmation</div>${pend.map(([from, x]) => `<div class="phr">${spoil() ? esc(x.txt) : "🕵️ Secret mission"}<small>${esc(nm(from))} → ${esc(nm(x.to))}</small><div class="row" style="margin-top:8px"><button class="btn sm alt" onclick="HA.misOk('${from}',false)">❌ Reject</button><button class="btn sm" onclick="HA.misOk('${from}',true)">✅ Approve +3</button></div></div>`).join("")}<p class="small muted">Normally the other person confirms on their phone. Use this if they can't.</p></div>` : ""}
<div class="card hero"><div class="kicker" style="color:#fff">Leader · live</div><h2>${H.players.length ? "👑 " + esc(H.players.slice().sort((a, b) => b.score - a.score)[0].name) : "Waiting…"}</h2><p style="margin:6px 0 0;opacity:.9">Points are automatic. Use + / − only for bonuses or corrections.</p></div>
<div class="card">${H.players.map(p => `<div class="pl"><div class="nm"><button style="font-weight:700;font-size:18px;text-align:left;padding:0" onclick="HA.rename('${p.id}')">${esc(p.name)}</button><div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap"><button class="lv ${p.level} lvbtn" onclick="HA.lv('${p.id}')">${LV[p.level]}</button><span class="chip" style="padding:3px 10px">🕵️ ${mdone(p.id)}</span><button class="chip" style="padding:3px 10px" onclick="HA.kick('${p.id}')">✕</button></div></div>
<button class="rb" style="background:rgba(255,107,87,.2)" onclick="HA.pen('${p.id}')">😈</button><button class="rb" onclick="HA.sc('${p.id}',-1)">−</button><div class="sc">${p.score}</div><button class="rb p" onclick="HA.sc('${p.id}',1)">+</button></div>`).join("") || `<p class="muted">Nobody has joined yet.</p>`}</div>
${H.pen ? `<div class="annb" style="background:rgba(255,107,87,.18)">😈 ${esc(H.pen.name)}: ${esc(H.pen.txt)} <button class="chip" onclick="HA.penClear()">Hide</button></div>` : ""}
<button class="btn sky" onclick="HA.addManual()">➕ Add player without phone</button><div style="height:10px"></div>${rankHtml(H.players, true)}${pfCard(H.pf)}<button class="btn alt" onclick="HA.resetScores()">Reset scores</button>`;
}
function hTools() {
  const url = joinUrl();
  return `<div class="card center"><div class="kicker">Room</div><div class="big" style="font-size:64px;color:var(--lime);letter-spacing:.08em">${esc(L.room)}</div><div class="qr">${qrSvg(url)}</div><button class="btn sm alt" onclick="copyLink()">Copy join link</button>
<p class="small muted" style="margin-top:10px">Status: <span class="dot ${online ? "ok" : "off"}"></span> ${online ? "connected" : "reconnecting…"}</p></div>
<div class="card"><div class="kicker">📺 TV screen</div><p style="margin:0 0 10px">Open this link on the TV, a laptop connected to the TV, or any big screen. It shows the QR, the timer, the game and the live scoreboard.</p><div class="row"><button class="btn sm sky" onclick="copyLink(1)">Copy TV link</button><a class="btn sm alt" href="${esc(joinUrl(1))}" target="_blank" rel="noopener">Open</a></div><p class="small muted" style="word-break:break-all">${esc(joinUrl(1))}</p></div>
<div class="card"><div class="kicker">Message on every screen 📣</div><p style="margin:0 0 10px">${H.ann ? esc(H.ann) : '<span class="muted">Nothing showing.</span>'}</p><div class="row"><button class="btn sm" onclick="HA.ann()">Write message</button>${H.ann ? `<button class="btn sm alt" onclick="HA.annClear()">Hide</button>` : ""}</div></div>
<div class="card"><div class="kicker">Feed</div>${H.feed.slice(0, 12).map(f => `<div class="small" style="padding:4px 0">${esc(f.txt)}</div>`).join("") || '<p class="muted">Nothing yet.</p>'}</div>
<div class="card"><div class="kicker">End of the night</div><button class="btn coral" onclick="HA.end()">End session &amp; wipe room</button><p class="small muted">Disconnects every phone and erases the room from the server.</p></div>`;
}
function joinUrl(tv) { return location.origin + location.pathname + "?room=" + encodeURIComponent(L.room) + (tv ? "&tv=1" : "") + (TEST_BROKER ? "&broker=" + encodeURIComponent(TEST_BROKER) : "") }
window.copyLink = tv => { const u = joinUrl(tv); try { navigator.clipboard.writeText(u).then(() => toast(tv ? "TV link copied" : "Link copied"), () => ask("Copy this link", () => {}, "", u)) } catch (e) { ask("Copy this link", () => {}, "", u) } };
function qrSvg(text) { try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) } catch (e) { return "" } }

/* ================= PLAYER ================= */
const P = { pub: null, priv: null, tab: "now" };
function sendJoin() { pub("up", { t: "join", id: L.me.id, name: L.me.name, level: L.me.level }) }
setInterval(() => { if (L.role === "player" && online && L.me && (!P.pub || !P.pub.players.some(p => p.id === L.me.id))) sendJoin() }, 5000);
const up = o => { const m = Object.assign({ id: L.me.id }, o); if (L.role === "host") hostIn(m); else pub("up", m) };
let lastScore = null;
function playerPub(m) {
  const prev = P.pub; P.pub = m;
  if (m.ann && m.ann !== (prev && prev.ann)) buzz([50, 40, 50]);
  if (m.pen && !m.pen.why && (L.role === "tv" || m.pen.id !== (L.me && L.me.id)) && m.pen.at !== L.penOther && Date.now() - m.pen.at < 60000) { L.penOther = m.pen.at; save(); setTimeout(() => showPen(m.pen, false), 30) }
  if (prev && prev.act !== m.act) { buzz(60); P.tab = "now"; window.scrollTo(0, 0) }
  if (L.role === "player") stopWatch(m);
  if (prev && prev.bomb && m.bomb && prev.bomb.phase === "live" && m.bomb.phase === "boom") { boomSnd(); buzz([400, 100, 400]); flash() }
  if (prev && prev.bomb && m.bomb && L.me && m.bomb.phase === "live" && m.bomb.holder === L.me.id && prev.bomb.holder !== L.me.id) buzz([150, 50, 150])
  if (m.podium && m.podium !== (prev && prev.podium)) { fanfare(); buzz([100, 50, 100, 50, 300]) }
  if (L.role === "player") {
    const me = m.players.find(p => p.id === L.me.id);
    if (me) { if (me.level !== L.me.level) { L.me.level = me.level; save() } if (lastScore != null && me.score > lastScore) bubble("+" + (me.score - lastScore)); lastScore = me.score }
  }
  if (L.role === "tv" && prev && m.pf && m.pf[0] && (!prev.pf || !prev.pf[0] || prev.pf[0].at !== m.pf[0].at)) ding();
  if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(); else P.pending = true;
}
function playerPriv(m) {
  const prevChat = P.priv && P.priv.chat && P.priv.chat.round;
  P.priv = m;
  if (m.chat && m.chat.round !== prevChat) buzz([40, 30, 40]);
  if (m.pen && m.pen.at !== L.penSeen) { L.penSeen = m.pen.at; save(); showPen(m.pen, true) }
  confCheck(m);
  if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(); else P.pending = true;
}
function bubble(t) { const b = document.createElement("div"); b.className = "bubble"; b.textContent = t + " 🎉"; document.body.appendChild(b); ding(); buzz([30, 30, 60]); setTimeout(() => b.remove(), 1800) }
function flash() { const b = document.createElement("div"); b.className = "boomflash"; document.body.appendChild(b); setTimeout(() => b.remove(), 900) }
function showPen(pn, mine) {
  beep(mine ? 2 : 1); buzz(mine ? [200, 100, 200] : 60); mCb = null;
  const head = pn.why ? (mine ? pn.why + " It exploded on you!" : pn.why + " " + esc(pn.name || "")) : (mine ? "You spoke Spanish!" : esc(pn.name) + " spoke Spanish!");
  sheet(`<div class="center"><div style="font-size:64px">${pn.why ? "💥" : "😈"}</div><div class="kicker">${head}</div><div class="prompt pink" style="min-height:120px;font-size:clamp(24px,7vw,32px);text-align:left">${esc(pn.txt)}</div><div style="height:14px"></div>${L.role === "tv" ? "" : `<button class="btn" onclick="mClose()">${mine ? "OK, I'll do it 😅" : "😂 Watch them do it"}</button>`}</div>`);
  if (L.role === "tv") setTimeout(mClose, 9000);
}
/* mission confirmations: the other person confirms on their own phone */
function confCheck(m) {
  const list = (m && m.conf) || []; L.confAns = L.confAns || {};
  const c = list.find(x => !L.confAns[x.from + "_" + x.at]); if (!c || confOpen === c.from + "_" + c.at || $("modal").classList.contains("on")) return;
  confOpen = c.from + "_" + c.at; mCb = null; buzz([80, 40, 80]); ding();
  sheet(`<div class="center"><div style="font-size:56px">🕵️</div><div class="kicker">Secret mission!</div><h3 style="font-size:22px;margin:4px 0 10px"><b>${esc(nm(c.from))}</b> says they completed this mission with you:</h3><div class="prompt lime" style="min-height:90px;font-size:clamp(20px,6vw,26px);text-align:left">${esc(c.txt)}</div><p class="muted">Did it really happen? 🤨</p><div class="row"><button class="btn alt" onclick="confAns('${c.from}',${c.at},0)">❌ No</button><button class="btn" onclick="confAns('${c.from}',${c.at},1)">✅ Yes!</button></div></div>`);
}
setInterval(() => { if (L.role === "player" && P.priv) confCheck(P.priv); else if (L.role === "host" && L.me && H) confCheck(privFor(L.me.id)) }, 3000);
window.confAns = (from, at, ok) => { L.confAns = L.confAns || {}; L.confAns[from + "_" + at] = 1; save(); confOpen = null; mClose(); up({ t: "misok", from, at, ok: !!ok }); toast(ok ? "Confirmed ✅ +3 for " + nm(from) : "Rejected ❌") };
document.addEventListener("focusout", () => setTimeout(() => { if (P.pending && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) { P.pending = false; render() } }, 50));
window.PT = k => { P.tab = k; render(); window.scrollTo(0, 0) };
function meHead(me) { return `<div class="row" style="gap:10px;margin-bottom:6px"><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:21px;font-family:var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(L.me.name)}${L.role === "host" ? ' <span class="small muted">(you)</span>' : ""}</div><div class="small muted">${lvTag(L.me.level)} <span class="chip" style="padding:2px 10px">🕵️ ${me ? me.md : 0}</span></div></div><div class="scorebig">${me ? me.score : 0}<small>pts · #${me ? rankOf(me.id) : "–"}</small></div></div>` }
function rankOf(id) { const s = (P.pub ? P.pub.players : []).slice().sort((a, b) => b.score - a.score); return s.findIndex(p => p.id === id) + 1 }
function playerApp() {
  const g = P.pub, me = g && g.players.find(p => p.id === L.me.id);
  let body;
  if (!g) body = `<div class="card center"><div style="font-size:52px">📡</div><h3>Connecting to room ${esc(L.room)}…</h3><p class="muted">If this takes long, check the code with the host.</p><button class="btn alt sm" onclick="leave()">Change room</button></div>`;
  else if (g.podium) body = podiumHtml(g);
  else if (P.tab === "board") body = rankHtml(g.players) + pfCard(g.pf);
  else if (P.tab === "mis") body = pMission(g, me);
  else if (P.tab === "help") body = pHelp();
  else body = (g.ann ? `<div class="annb">📣 ${esc(g.ann)}</div>` : "") + (g.pen && !g.pen.why && Date.now() - g.pen.at < 60000 && g.pen.id !== L.me.id ? `<div class="annb" style="background:rgba(255,107,87,.18)">😈 ${esc(g.pen.name)}: ${esc(g.pen.txt)}</div>` : "") + pNow(g, me);
  const misDot = me && !me.mp && me.md < 4 ? " ●" : "";
  return `${topBar(`<span id="dot" class="dot ${online ? "ok" : "off"}"></span><button class="chip" onclick="leave()">${esc(L.room)} ⎋</button>`)}<div class="wrap">${meHead(me)}${body}</div>${nav([["now", "🎬", "Live"], ["mis", "🕵️", "Mission" + misDot], ["board", "🏆", "Scores"], ["help", "💬", "Phrases"]], P.tab, "PT")}`;
}
window.leave = () => sure("Leave this room?", () => { try { cli && cli.end(true) } catch (e) {} L = { me: L.me ? { id: L.me.id, name: L.me.name, level: L.me.level } : null }; save(); location.href = location.pathname }, "Leave");
function actHead(id, sub) { const a = AG[AGI(id)]; return `<div class="card hero"><div class="kicker" style="color:#fff">Now · ${esc(a.at)}</div><h2>${a.e} ${esc(a.n)}</h2>${sub ? `<p style="margin:6px 0 0;opacity:.92">${sub}</p>` : ""}</div>` }
function voteGrid(k, opts, cls) {
  const my = (L.votes || {})[k];
  return `<div class="pgrid ${cls || ""}">${opts.map(o => `<button class="pbtn ${my != null && String(my) === String(o.v) ? "on" : ""}" onclick="vote('${k}','${o.v}')">${o.label}</button>`).join("")}</div><p class="small muted center" style="margin-top:8px">${my != null ? "✅ Sent · you can change it" : "Tap to vote"}</p>`;
}
window.vote = (k, c) => { L.votes = L.votes || {}; L.votes[k] = c; save(); up({ t: "vote", k, c }); buzz(25); render() };
const others = g => g.players.filter(p => p.id !== L.me.id);
const lvl = () => L.me.level;
function stars(k) { return voteGrid(k, [1, 2, 3].map(v => ({ v, label: `<span style="font-size:24px">${"👏".repeat(v)}</span><br><small>${["OK", "Good!", "AMAZING"][v - 1]}</small>` })), "g3") }
function pNow(g, me) {
  const a = g.act;
  if (a === "join") return actHead("join", "You're in! Check your 🕵️ <b>Mission</b> tab — secretly!") + `<div class="card"><div class="kicker">In the room · ${g.players.length}</div>${g.players.map(p => `<div class="mvp"><span style="flex:1;font-weight:600">${esc(p.name)}${p.id === L.me.id ? " (you)" : ""}</span>${lvTag(p.level)}</div>`).join("")}</div>${phraseCard(lvl())}`;
  if (a === "bomb") return pBomb(g);
  if (a === "yn") return pYn(g);
  if (a === "tune") return pTune(g);
  if (a === "emo") return pEmo(g);
  if (a === "spell") return pSpell(g);
  if (a === "stop") return pStop(g);
  if (a === "bl") return pBl(g);
  if (a === "brk") return actHead("brk", "Eat, drink… and complete your secret mission! 🕵️") + timerBox() + `<button class="btn" onclick="PT('mis')">🕵️ Open my mission</button><div style="height:10px"></div><div class="card"><div class="kicker">Try saying</div>${(lvl() === "b" ? ["Can I have some…, please?", "This is delicious!", "What is this called in English?"] : lvl() === "i" ? ["Could you pass me the…?", "Have you tried the…? It's amazing.", "Who made this?"] : ["I could eat this every day.", "What's the secret ingredient?", "Describe this snack like a food critic!"]).map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  if (a === "gift") return pGift(g);
  if (a === "chat") return pChat(g);
  if (a === "scene") return pScene(g);
  if (a === "end") return pEnd(g);
  return "";
}
/* 🕵️ mission tab */
function myMissions() { return sshuffle(MISSIONS[lvl()], seed(L.room + "|mis|" + L.me.id)) }
function pMission(g, me) {
  if (!me) return `<div class="card center"><p class="muted">Connecting…</p></div>`;
  const list = myMissions(), skip = L.misSkip || 0, cur = list[(me.md + skip) % list.length];
  let h = `<div class="card hero"><div class="kicker" style="color:#fff">Secret mission · all night · +3 each</div><h2>🕵️ ${me.md >= 4 ? "Mission master!" : "Mission " + (me.md + 1) + " of 4"}</h2><p style="margin:6px 0 0;opacity:.92">Don't tell anybody! When you complete it, choose the person: they confirm on their phone.</p></div>`;
  if (me.md >= 4) return h + `<div class="card center"><div style="font-size:56px">🏅</div><p>You completed all 4 missions. Legend.</p></div>`;
  if (me.mp) return h + `<div class="card center"><div style="font-size:48px">⏳</div><h3>Waiting for ${esc(nm(me.mp))} to confirm…</h3><p class="muted">Their phone is asking them right now.</p><button class="btn sm alt" onclick="misCancel()">Cancel</button></div>`;
  h += `<div class="reveal ${P.misShow ? "show" : ""}" onclick="P.misShow=!P.misShow;render()" style="min-height:190px">${P.misShow ? `<div><div class="emo">🕵️</div><div style="font-family:var(--fd);font-weight:800;font-size:clamp(22px,6.6vw,30px);margin-top:10px;line-height:1.15">${esc(cur)}</div><div class="small" style="margin-top:10px;opacity:.85">Tap to hide</div></div>` : `<div><div class="emo">🔒</div><div class="big" style="font-size:26px;margin-top:10px">Tap to see your mission</div><div class="muted">Hide your screen!</div></div>`}</div>
<div style="height:12px"></div><button class="btn" onclick="misDone()">✅ Done! Who was it?</button><div style="height:8px"></div>
<button class="btn sm alt" style="width:100%" onclick="misSkip()" ${skip >= 1 ? "disabled style='opacity:.4;width:100%'" : ""}>🔄 Change mission (${1 - Math.min(1, skip)} left)</button>`;
  return h;
}
window.misDone = () => { const g = P.pub; if (!g) return; mCb = null; sheet(`<h3 style="font-size:24px;margin-bottom:4px">Who helped you complete it?</h3><p class="muted" style="margin:0 0 10px">They'll confirm on their phone.</p><div class="pgrid">${others(g).map(p => `<button class="pbtn" onclick="mClose();misSend('${p.id}')">${esc(p.name)}</button>`).join("")}</div><div style="height:12px"></div><button class="btn alt" onclick="mClose()">Cancel</button>`) };
window.misSend = to => { const me = P.pub.players.find(p => p.id === L.me.id); const list = myMissions(); const txt = list[(me.md + (L.misSkip || 0)) % list.length]; up({ t: "mis", to, txt }); P.misShow = false; toast("Sent to " + nm(to) + " ⏳"); buzz(30) };
window.misCancel = () => up({ t: "miscancel" });
window.misSkip = () => { if ((L.misSkip || 0) >= 1) return; sure("Change your mission? You can only do this once.", () => { L.misSkip = (L.misSkip || 0) + 1; save(); P.misShow = true; render() }, "Change") };
/* 💣 */
function pBomb(g) {
  const B = g.bomb, mine = B.holder === L.me.id;
  let h = actHead("bomb", B.round ? `Round ${B.round}` : "Get ready… the bomb is coming!");
  if (B.phase === "idle") return h + `<div class="card center"><div style="font-size:80px">💣</div><p class="muted">When it's on your phone: say a word, then pass it fast!</p></div>`;
  if (B.phase === "boom") return h + `<div class="reveal imp" style="min-height:280px"><div><div class="emo">💥</div><div class="big" style="margin-top:8px">BOOM!</div><div style="font-size:22px;font-weight:700;margin-top:8px">${B.boomId === L.me.id ? "It exploded on YOU 😵" : esc(nm(B.boomId)) + " exploded!"}</div><div style="margin-top:6px;font-weight:600">${B.boomId === L.me.id ? "Do your penalty 😈" : "You survived: +1 🎉"}</div>${g.pen && g.pen.why && g.pen.id === B.boomId ? `<div class="phr" style="margin-top:12px;background:rgba(0,0,0,.25);color:#fff">😈 ${esc(g.pen.txt)}</div>` : ""}</div></div>`;
  const hp = g.players.find(p => p.id === B.holder); const cat = BOMB[B.cat][["b", "i", "a"].indexOf(mine ? lvl() : (hp ? hp.level : "b"))];
  if (mine) {
    const opts = others(g).filter(p => !(p.id === B.from && g.players.length > 2));
    return h + `<div class="bombhot"><div class="bombe big2">💣</div><div class="kicker" style="color:#fff">You have the bomb!</div><div class="cat">${esc(cat)}</div><div style="font-weight:700;margin-top:6px">Say one ➜ then pass it! 👇</div></div>
<div class="pgrid big">${opts.map(p => `<button class="pbtn" onclick="bPass('${p.id}')">${esc(p.name)}</button>`).join("")}</div>${B.from ? `<p class="small muted center">You can't pass it back to ${esc(nm(B.from))}.</p>` : ""}`;
  }
  return h + `<div class="card center"><div class="bombe">💣</div><div class="kicker">The bomb is with</div><div class="big" style="font-size:40px;color:var(--coral)">${esc(nm(B.holder))}</div><div class="phr" style="margin-top:12px">${esc(cat)}</div><p class="muted">Listen! Repeated word or silence? Shout it! 📢</p></div>`;
}
window.bPass = to => { up({ t: "pass", to }); buzz(30) };
/* 🎵 */
const EQ = `<div class="eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
function tuneLeft(T) { const k = "t" + T.n; P.tuneSeen = P.tuneSeen || {}; if (!P.tuneSeen[k]) P.tuneSeen[k] = Date.now(); return TUNE_DELAY - (Date.now() - P.tuneSeen[k]) / 1000 }
function pTune(g) {
  const T = g.tune; let h = actHead("tune", T.n ? `${TUNE_PACK[T.pack]} · song ${T.n}` : "Listen and choose the song. Fastest wins!");
  if (L.role === "host") return h + `<div class="card center"><div style="font-size:64px">🎧</div><h3>You're the DJ!</h3><p class="muted">You know the songs, so you don't play this one. Run it from the Run tab.</p></div>`;
  if (!T.n || T.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">🎵</div><p class="muted">Get ready… the music is coming!</p></div>${tuneHow()}`;
  if (T.phase === "ready") return h + `<div class="card center">${EQ}<h3>Get ready 🎧</h3><p class="muted">The host is putting the song on…</p></div>${tuneHow()}`;
  if (T.phase === "listen") {
    const mine = L.tune && L.tune.n === T.n ? L.tune : null;
    if (mine) return h + `<div class="card center">${EQ}<div style="font-size:48px">🔒</div><h3>Locked in: ${"ABCD"[mine.c]}</h3><p class="muted">${(mine.ms / 1000).toFixed(1)} s · ${T.answered.length}/${T.need} answered</p></div>`;
    const left = Math.ceil(tuneLeft(T));
    if (left > 0) return h + `<div class="tunewait">${EQ}<div class="big" style="font-size:96px">${left}</div><div style="font-weight:700;font-size:20px">Listen… 👂</div><div class="small" style="opacity:.85">The options appear in ${left} s</div></div>`;
    return h + `<p class="center" style="font-weight:800;font-size:20px;margin:4px 0 10px">Which song is it? ⚡</p><div class="tuneopts">${T.opts.map((o, i) => `<button class="tuneopt c${i}" onclick="tunePick(${i})"><b>${"ABCD"[i]}</b><span>${esc(o)}</span></button>`).join("")}</div>`;
  }
  const r = (T.res || []).find(x => x.id === L.me.id), my = T.picks && T.picks[L.me.id];
  return h + `<div class="giftbox"><div class="kicker">The song was</div><div class="cat" style="color:#14111f">${esc(T.song[0])}</div><div style="font-weight:700">${esc(T.song[1])}</div></div>
<p class="center" style="font-weight:800;font-size:22px;margin:6px 0 12px">${r ? `✅ Correct! +${r.pts}${r.pts === 3 ? " ⚡ fastest!" : ""}` : my ? `❌ You chose “${esc(T.opts[my.c])}”` : "😴 No answer"}</p>
<div class="card"><div class="kicker">Points</div>${tuneRes(T.res)}</div>${tuneSpotHtml(T, false)}`;
}
function tuneHow() { return `<div class="card"><div class="kicker">How to win</div><div class="phr">⚡ Fastest correct answer: +3</div><div class="phr">🥈 Second: +2 · Everybody else correct: +1</div><div class="phr">🎤 Then talk about the song: +1</div></div>` }
window.tunePick = c => { const T = P.pub && P.pub.tune; if (!T || T.phase !== "listen" || (L.tune && L.tune.n === T.n)) return; const ms = Math.max(0, Date.now() - (P.tuneSeen["t" + T.n] + TUNE_DELAY * 1000)); L.tune = { n: T.n, c, ms }; save(); up({ t: "tune", n: T.n, c, ms }); buzz(40); render() };
/* countdown refresh + resend answers until the host has them (the host may be in YouTube/Spotify) */
setInterval(() => { const g = P.pub; if (L.role === "host" || !g || g.act !== "tune" || g.tune.phase !== "listen") return; const T = g.tune;
  if (L.role === "player" && L.tune && L.tune.n === T.n) return;
  const left = tuneLeft(T); if (left > -1 && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) render() }, 500);
setInterval(() => { const g = P.pub; if (L.role === "player" && g && g.act === "tune" && g.tune.phase === "listen" && L.tune && L.tune.n === g.tune.n && !g.tune.answered.includes(L.me.id)) up({ t: "tune", n: g.tune.n, c: L.tune.c, ms: L.tune.ms }) }, 2500);
/* 😀 */
function seenAt(key) { P.seen = P.seen || {}; if (!P.seen[key]) P.seen[key] = Date.now(); return P.seen[key] }
function pEmo(g) {
  const E = g.emo; let h = actHead("emo", E.n ? "Movie " + E.n : "Emojis = a movie. Fastest wins!");
  if (!E.n || E.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">🍿</div><p class="muted">Get ready… the first emojis are coming!</p></div>`;
  h += `<div class="emobox">${E.q}</div>`;
  if (E.phase === "q") {
    seenAt("e" + E.n); const mine = L.emoA && L.emoA.n === E.n ? L.emoA : null;
    if (mine) return h + `<div class="card center"><div style="font-size:44px">🔒</div><h3>Locked in: ${"ABCD"[mine.c]}</h3><p class="muted">${(mine.ms / 1000).toFixed(1)} s · ${E.answered.length}/${E.need} answered</p></div>`;
    return h + `<div class="tuneopts">${E.opts.map((o, i) => `<button class="tuneopt c${i}" onclick="emoPick(${i})"><b>${"ABCD"[i]}</b><span>${esc(o)}</span></button>`).join("")}</div>`;
  }
  const r = (E.res || []).find(x => x.id === L.me.id), my = E.picks && E.picks[L.me.id];
  return h + `<div class="giftbox"><div class="kicker">The movie was</div><div class="cat" style="color:#14111f">${esc(E.title)}</div></div><p class="center" style="font-weight:800;font-size:22px;margin:6px 0 12px">${r ? `✅ Correct! +${r.pts}${r.pts === 3 ? " ⚡ fastest!" : ""}` : my ? `❌ You chose “${esc(E.opts[my.c])}”` : "😴 No answer"}</p><div class="card"><div class="kicker">Points</div>${tuneRes(E.res)}</div>${tuneSpotHtml(E, false)}`;
}
window.emoPick = c => { const E = P.pub && P.pub.emo; if (!E || E.phase !== "q" || (L.emoA && L.emoA.n === E.n)) return; const ms = Math.max(0, Date.now() - (L.role === "host" ? H.emo.start : seenAt("e" + E.n))); L.emoA = { n: E.n, c, ms }; save(); up({ t: "emo", n: E.n, c, ms }); buzz(40); render() };
/* 🔊 */
function pSpell(g) {
  const S = g.spell; let h = actHead("spell", S.n ? SPELL_LV[S.lv] + " · word " + S.n : "Listen to the speaker and type the word!");
  if (!S.n || S.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">🔊</div><p class="muted">Listen carefully… the first word is coming!</p></div>`;
  if (S.phase === "ready") return h + `<div class="card center">${EQ}<h3>Get ready 👂</h3><p class="muted">Listen to the speaker…</p></div>`;
  if (S.phase === "listen") {
    seenAt("s" + S.n); const mine = L.spA && L.spA.n === S.n ? L.spA : null;
    if (mine) return h + `<div class="card center"><div style="font-size:44px">✍️</div><h3>Sent: “${esc(mine.a)}”</h3><p class="muted">${(mine.ms / 1000).toFixed(1)} s · ${S.answered.length}/${S.need} answered</p></div>`;
    return h + `<div class="tunewait" style="padding:16px">${EQ}<div style="font-weight:800;font-size:20px">Listen and type the word 👂</div></div><div class="card"><input class="in" id="spIn" maxlength="40" placeholder="Type the word…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" style="font-size:24px;text-align:center" onkeydown="if(event.key==='Enter')spSend()"><div style="height:10px"></div><button class="btn" onclick="spSend()">Send ✈️</button><p class="small muted center">You can only send once. Check your spelling!</p></div>`;
  }
  const r = (S.res || []).find(x => x.id === L.me.id), my = S.ans && S.ans[L.me.id];
  return h + `<div class="giftbox"><div class="kicker">The word was</div><div class="cat" style="color:#14111f;letter-spacing:.04em">${esc(S.word)}</div></div><p class="center" style="font-weight:800;font-size:22px;margin:6px 0 12px">${r ? `✅ Perfect! +${r.pts}${r.pts === 3 ? " ⚡ fastest!" : ""}` : my ? `❌ You wrote “${esc(my.a)}”` : "😴 No answer"}</p><div class="card"><div class="kicker">Answers</div>${spellTable(g.players, S.ans, S.word, S.res)}</div>`;
}
window.spSend = () => { const S = P.pub && P.pub.spell; const i = $("spIn"); if (!S || S.phase !== "listen" || !i) return; const a = i.value.trim(); if (!a) return toast("Type the word!"); if (L.spA && L.spA.n === S.n) return; const ms = Math.max(0, Date.now() - (L.role === "host" ? H.spell.start : seenAt("s" + S.n))); L.spA = { n: S.n, a, ms }; save(); up({ t: "spell", n: S.n, a, ms }); buzz(40); i.blur(); render() };
/* ✋ */
let stT = null;
function stSend(stop) { const St = P.pub && P.pub.stop; if (!St || !L.st || L.st.n !== St.n) return; up({ t: "stw", n: St.n, w: L.st.w, stop: !!stop }) }
window.stIn = (k, v) => { const St = P.pub.stop; if (!L.st || L.st.n !== St.n) L.st = { n: St.n, w: ["", "", "", "", ""] }; L.st.w[k] = v; save(); clearTimeout(stT); stT = setTimeout(() => stSend(false), 700); const b = $("stBtn"); if (b) b.disabled = !L.st.w.every(x => x.trim()) };
window.stStop = () => { if (!L.st || !L.st.w.every(x => x.trim())) return toast("Fill all 5 first!"); clearTimeout(stT); stSend(true); buzz([80, 40, 80]); toast("✋ STOP!") };
function pStop(g) {
  const St = g.stop; let h = actHead("stop", St.n ? "Round " + St.n : "A letter + 5 categories. In English!");
  if (!St.n || St.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">✋</div><p class="muted">Get ready! Categories:</p><div class="chips" style="justify-content:center">${STOP_CATS.map(c => `<span>${esc(c)}</span>`).join("")}</div></div>`;
  if (St.phase === "write" || St.phase === "closing") {
    if (!L.st || L.st.n !== St.n) { L.st = { n: St.n, w: ["", "", "", "", ""] }; save() }
    const full = L.st.w.every(x => x.trim());
    return h + `<div class="row" style="align-items:center;margin-bottom:10px"><div class="stopL">${esc(St.letter)}</div><div style="flex:1">${St.phase === "closing" ? `<div class="annb" style="background:var(--coral);color:#fff;margin:0">✋ STOP${St.stopBy ? " by " + esc(nm(St.stopBy)) : ""}! 5 seconds!</div>` : timerBox()}</div></div>
<div class="card">${STOP_CATS.map((c, k) => `<label class="f" style="margin-top:${k ? 10 : 0}px">${esc(c)}</label><input class="in" maxlength="30" value="${esc(L.st.w[k])}" placeholder="${esc(St.letter)}…" autocomplete="off" autocorrect="off" spellcheck="false" oninput="stIn(${k},this.value)">`).join("")}</div>
<button class="btn coral" id="stBtn" style="min-height:84px;font-size:28px;font-family:var(--fd)" onclick="stStop()" ${full && St.phase === "write" ? "" : "disabled"}>✋ STOP!</button><p class="small muted center">Fill all 5 to press STOP. Unique word +2 · repeated +1</p>`;
  }
  const my = St.sc && St.sc.pts[L.me.id];
  return h + `<div class="row" style="align-items:center;margin-bottom:10px"><div class="stopL">${esc(St.letter)}</div><div style="flex:1;font-weight:800;font-size:22px">${St.phase === "done" ? `✅ You got +${my || 0}` : `👀 Checking… you have +${my || 0} so far`}</div></div><div class="card">${stopTable(St.subs, St.rej, St.sc, false)}</div>`;
}
/* resend answers until the host has them, and react to STOP */
setInterval(() => { const g = P.pub; if (L.role !== "player" || !g) return;
  if (g.act === "emo" && g.emo.phase === "q" && L.emoA && L.emoA.n === g.emo.n && !g.emo.answered.includes(L.me.id)) up({ t: "emo", n: g.emo.n, c: L.emoA.c, ms: L.emoA.ms });
  if (g.act === "spell" && g.spell.phase === "listen" && L.spA && L.spA.n === g.spell.n && !g.spell.answered.includes(L.me.id)) up({ t: "spell", n: g.spell.n, a: L.spA.a, ms: L.spA.ms });
  if (g.act === "stop" && (g.stop.phase === "write" || g.stop.phase === "closing") && L.st && L.st.n === g.stop.n && L.st.w.some(x => x) && !g.stop.sent.includes(L.me.id)) stSend(false);
}, 2500);
let lastStopPh = null;
function stopWatch(m) {
  const St = m.stop; if (!St || m.act !== "stop") { lastStopPh = null; return } const key = St.n + St.phase;
  if (key === lastStopPh) return; const prev = lastStopPh; lastStopPh = key;
  if (St.phase === "closing") { clearTimeout(stT); stSend(false); buzz([200, 80, 200]); beep(1); toast("✋ STOP! 5 seconds!"); if (prev) { const b = $("stBtn"); if (b) b.disabled = true } }
  if (St.phase === "review" && document.activeElement && /INPUT/.test(document.activeElement.tagName)) document.activeElement.blur();
}
/* 🙊 */
function pYn(g) {
  const Y = g.yn; let h = actHead("yn", "Don't say YES or NO!");
  if (!Y.seat) return h + `<div class="card center"><p class="muted">Waiting for the first person in the hot seat…</p></div>${ynTips()}`;
  const mine = Y.seat === L.me.id;
  h += `<div class="card center" style="padding:14px"><div class="kicker">${mine ? "🔥 YOU are in the hot seat!" : "In the hot seat"}</div><div class="big" style="font-size:38px;color:${mine ? "var(--lime)" : "var(--ink)"}">${esc(nm(Y.seat))}</div></div>${timerBox()}`;
  if (Y.phase === "caught") h += `<div class="reveal imp" style="min-height:160px;margin-top:12px"><div><div class="emo">🙊</div><div class="big" style="font-size:30px;margin-top:6px">CAUGHT!</div><div style="font-weight:700;margin-top:6px">by ${esc(nm(Y.catcher))}${Y.catcher === L.me.id ? " (you! +2)" : ""}</div></div></div>`;
  else if (Y.phase === "survived") h += `<div class="reveal show" style="min-height:160px;margin-top:12px"><div><div class="emo">🛡️</div><div class="big" style="font-size:30px;margin-top:6px">SURVIVED!</div><div style="font-weight:700;margin-top:6px">${mine ? "+3 for you!" : esc(nm(Y.seat)) + " +3"}</div></div></div>`;
  else if (mine) h += `<div class="card"><div class="kicker">Safe answers 🛡️</div><div class="chips">${YN_SAFE[lvl()].map(x => `<span>${esc(x)}</span>`).join("")}</div><p class="small muted" style="margin:10px 0 0">No nodding or shaking your head either! 😏</p></div>`;
  else h += `${Y.claim ? `<div class="annb" style="background:var(--coral);color:#fff">🚨 ${esc(nm(Y.claim))} says CAUGHT!</div>` : ""}<div style="height:12px"></div><button class="btn coral" style="min-height:96px;font-size:28px;font-family:var(--fd)" onclick="caught()" ${Y.phase !== "live" ? "disabled style='opacity:.5;min-height:96px;font-size:28px'" : ""}>🚨 CAUGHT!</button><p class="small muted center">${Y.phase === "live" ? "Only if they really said yes or no!" : "Wait for the host to start…"}</p><div class="card"><div class="kicker">Trap questions 🎣</div>${YN_TRAPS[lvl()].map(x => `<div class="phr">${esc(x.replace("___", nm(Y.seat)))}</div>`).join("")}</div>`;
  return h;
}
function ynTips() { return `<div class="card"><div class="kicker">When it's your turn, say…</div><div class="chips">${YN_SAFE[lvl()].map(x => `<span>${esc(x)}</span>`).join("")}</div></div>` }
window.caught = () => { up({ t: "caught" }); buzz([60, 40, 60]); toast("🚨 Sent!") };
/* 🤥 */
function pBl(g) {
  const B = g.bl; let h = actHead("bl", "Write a fake answer that sounds real. Then find the truth!");
  if (!B.n || B.phase === "idle") return h + `<div class="card center"><p class="muted">Waiting for the first crazy fact…</p></div>`;
  h += `<div class="prompt" style="min-height:130px;font-size:clamp(22px,6.6vw,30px)"><span>${B.e} ${esc(B.q)}</span></div><div style="height:10px"></div>${timerBox()}`;
  if (B.phase === "write") {
    const sent = (B.sent || []).includes(L.me.id); L.bl = L.bl && L.bl.n === B.n ? L.bl : { n: B.n, a: "" };
    h += `<div class="card"><div class="kicker">Your FAKE answer ${sent ? "· ✅ sent" : ""}</div><input class="in" id="blIn" maxlength="50" placeholder="${lvl() === "b" ? "1–3 words" : "Make it sound real!"}" value="${esc(L.bl.a)}" oninput="L.bl.a=this.value;save()" onkeydown="if(event.key==='Enter')blSend()"><div style="height:10px"></div><button class="btn" onclick="blSend()">${sent ? "Update" : "Send"} ✈️</button><p class="small muted center">${(B.sent || []).length} / ${g.players.length} answers in</p></div>`;
  } else if (B.phase === "vote") {
    const my = (L.bl && L.bl.n === B.n) ? norm(L.bl.a) : "";
    h += `<div class="card"><h3>Which one is TRUE? 🤔</h3>${B.opts.map((o, k) => { const own = my && norm(o.t) === my; const v = (L.votes || {})["bl" + B.n]; return `<button class="item ${v != null && +v === k ? "on" : ""}" ${own ? "disabled style='opacity:.45'" : `onclick="vote('bl${B.n}','${k}')"`}><span class="rk">${"ABCDEFGHIJ"[k]}</span><span>${esc(o.t)}${own ? " <small>(yours)</small>" : ""}</span></button>` }).join("")}<p class="small muted center">${B.votes} / ${g.players.length} voted</p></div>`;
  } else if (B.phase === "reveal") {
    const v = (L.votes || {})["bl" + B.n];
    h += `<div class="card"><div class="kicker">The truth: ${esc(B.truth)}</div>${B.opts.map((o, k) => `<div class="phr ${o.tr ? "truth" : ""}">${"ABCDEFGHIJ"[k]}. ${esc(o.t)} ${o.tr ? "✅" : ""}<small>${o.tr ? "THE TRUTH" : "by " + o.by.map(nm).map(esc).join(", ")} · ${o.nv} votes${v != null && +v === k ? " · your vote" : ""}</small></div>`).join("")}
${(B.lucky || []).includes(L.me.id) ? `<p style="font-weight:700">🤯 You wrote the real answer! +2</p>` : v != null ? `<p style="font-weight:700">${B.opts[+v] && B.opts[+v].tr ? "✅ You found the truth! +2" : "😵 You were fooled!"}</p>` : ""}</div>`;
  }
  return h;
}
window.blSend = () => { const i = $("blIn"); const a = (i ? i.value : L.bl.a).trim(); if (!a) return toast("Write something!"); L.bl.a = a; save(); up({ t: "bl", n: P.pub.bl.n, a }); toast("Sent! ✈️"); buzz(30); if (i) i.blur() };
/* 🎁 */
function pGift(g) {
  const G = g.gift; let h = actHead("gift", "Open the gift and say thank you like you LOVE it!");
  if (!G.who || G.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">🎁</div><p class="muted">Who's going to open the first gift?</p></div>${giftPhr()}`;
  const mine = G.who === L.me.id;
  h += `<div class="giftbox"><div class="kicker">${mine ? "🎁 Your gift!" : "A gift for " + esc(nm(G.who))}</div><div style="font-size:84px;line-height:1">${G.gift[0]}</div><div class="cat" style="color:#14111f">${esc(G.gift[1])}</div></div>`;
  if (G.phase === "open") h += `<div style="height:10px"></div>${timerBox()}${mine ? giftPhr() : `<p class="center muted">Watch the performance… then rate it 👏</p>`}`;
  if (G.phase === "rate") h += mine ? `<div class="card center"><p style="font-weight:700">Everybody is rating you… 😬</p><p class="muted">${G.votes} votes</p></div>` : `<div class="card"><h3>How convincing was ${esc(nm(G.who))}?</h3>${stars("gift" + G.n)}</div>`;
  if (G.phase === "done") h += `<div class="prompt lime center" style="justify-content:center;min-height:110px;margin-top:12px">👏 ${esc(nm(G.who))} +${G.pts}</div>`;
  return h;
}
function giftPhr() { return `<div class="card"><div class="kicker">Say thank you like this</div>${GIFT_PHR[lvl()].map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>` }
/* 🗣️ */
function pChat(g) {
  const C = g.chat, pv = P.priv && P.priv.chat && P.priv.chat.round === C.round ? P.priv.chat : null;
  let h = actHead("chat", C.round ? `Round ${C.round}` : "Find a partner, talk, and use your secret word!");
  if (!C.round || C.phase === "idle") return h + `<div class="card center"><p class="muted">Waiting for the pairs…</p></div>`;
  const grp = (C.pairs || []).find(x => x.includes(L.me.id)) || [];
  const mates = grp.filter(id => id !== L.me.id);
  h += `<div class="card center" style="padding:14px"><div class="kicker">Your partner${mates.length > 1 ? "s" : ""}</div><div class="big" style="font-size:36px;color:var(--lime)">${mates.length ? esc(mates.map(nm).join(" & ")) : "—"}</div></div>`;
  if (C.phase === "talk") {
    const qs2 = sshuffle(CHATQ[lvl()], seed(L.room + "|cq|" + C.round + "|" + L.me.id)).slice(0, 3);
    h += timerBox() + `<div class="card"><div class="kicker">🤫 Your secret word · use it!</div><div class="secret">${pv ? esc(pv.word) : "…"}</div></div><div class="card"><div class="kicker">Ask your partner</div>${qs2.map(q => `<div class="phr">${esc(q)}</div>`).join("")}</div>`;
  } else if (C.phase === "guess") {
    if (!pv || !pv.opts) h += `<div class="card center"><p class="muted">Waiting for the others…</p></div>`;
    else h += `<div class="card"><h3>What was ${esc(nm(pv.target))}'s secret word? 🕵️</h3>${voteGrid("cg" + C.round, pv.opts.map((w, k) => ({ v: k, label: esc(w) })))}</div>`;
  } else if (C.phase === "reveal") h += `<div class="card"><div class="kicker">Results</div>${chatRes((C.res || []).filter(r => grp.includes(r.g)))}</div>`;
  return h;
}
/* 🎭 */
function pScene(g) {
  const S = g.scene; let h = actHead("scene", "Characters, a place, a problem… action!");
  if (!S.n || S.phase === "idle") return h + `<div class="card center"><div style="font-size:72px">🎬</div><p class="muted">Waiting for the first scene…</p></div>`;
  const mine = (S.actors || []).includes(L.me.id); const line = P.priv && P.priv.line && P.priv.line.n === S.n ? P.priv.line.txt : null;
  h += `<div class="card"><div class="kicker">${S.phase === "prep" ? "⏳ Preparing" : S.phase === "act" ? "🎬 ACTION!" : S.phase === "rate" ? "👏 Rate the scene" : "✅ Done"}</div>${sceneCard(S)}</div>${S.phase === "prep" || S.phase === "act" ? timerBox() : ""}`;
  if (mine && (S.phase === "prep" || S.phase === "act")) h += `<div class="card" style="border-color:var(--pink)"><div class="kicker">🤫 Your secret line · you MUST say it</div><div class="secret" style="font-size:24px">“${esc(line || "…")}”</div></div><div class="card"><div class="kicker">Useful lines</div>${SCENE_PHR[lvl()].map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  if (S.phase === "rate") h += mine ? `<div class="card center"><p style="font-weight:700">The audience is rating you… 🍿</p><p class="muted">${S.votes} votes</p></div>` : `<div class="card"><h3>Rate the scene</h3>${stars("sc" + S.n)}</div>`;
  if (S.phase === "done") h += `<div class="prompt lime center" style="justify-content:center;min-height:100px">🎭 +${S.pts} each actor</div>`;
  return h;
}
/* 🏆 */
function pEnd(g) {
  const M = g.mvp; let h = actHead("end", "Thank you! Missions report, MVP… and the winner!");
  h += misReport(g.mis || [], nm);
  if (M.phase === "vote") h += `<div class="card"><h3>Who was the MVP tonight? ⭐</h3>${voteGrid("mvp", others(g).map(p => ({ v: p.id, label: esc(p.name) })))}<p class="small muted center">${M.votes} / ${g.players.length} voted</p></div>`;
  else h += `<div class="prompt pink center" style="justify-content:center;flex-direction:column">⭐ MVP ⭐<br>${esc((M.win || []).map(nm).join(" & "))}</div>`;
  return h + rankHtml(g.players, true, g.bd) + `<div class="card"><div class="kicker">Tell the group</div><div class="phr">What new word or phrase did you learn today?</div></div>`;
}
function podiumHtml(g) {
  const s = g.players.slice().sort((a, b) => b.score - a.score); const top = s[0] ? s.filter(p => p.score === s[0].score) : [];
  const slot = (p, k, hgt) => p ? `<div class="pod p${k}"><div class="pn">${esc(p.name)}</div><div class="pb" style="height:${hgt}px"><span>${["🥇", "🥈", "🥉"][k - 1]}</span><b>${p.score}</b></div></div>` : `<div class="pod"></div>`;
  return `<div class="podium-wrap"><div class="confetti">${Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 10) * .25}s;background:${["#D4FF3F", "#FF6B57", "#6FD3FF", "#FF7EDB", "#FFC83D", "#4BE3A0"][i % 6]}"></i>`).join("")}</div>
<div class="kicker center" style="color:var(--sun)">🎄 Tonight's winner 🎄</div><div class="winner">${esc(top.map(p => p.name).join(" & ") || "—")}</div><div class="center muted" style="font-weight:700;margin-bottom:18px">${top[0] ? top[0].score + " points" : ""}</div>
<div class="podium">${slot(s[1], 2, 135)}${slot(s[0], 1, 175)}${slot(s[2], 3, 110)}</div></div>${awardsCard(g.awards, nm)}${rankHtml(g.players, true, g.bd)}`;
}
function phraseCard(l) { return `<div class="card"><div class="kicker">Useful phrases · ${LV[l]}</div>${PHR[l].map(p => `<div class="phr">${esc(p[0])}<small>${esc(p[1])}</small></div>`).join("")}</div>` }
function pHelp() { const l = P.phl || lvl(); return `<div class="tabs">${["b", "i", "a"].map(x => `<button class="${l === x ? "on" : ""}" onclick="P.phl='${x}';render()">${LV[x]}</button>`).join("")}</div>${phraseCard(l)}` }

/* ================= TV ================= */
function tvApp() {
  const g = P.pub;
  if (!g) return `<div class="tv"><div class="tvmain center" style="grid-column:1/-1"><div style="font-size:90px">📺</div><h2 style="font-size:48px">Connecting to room ${esc(L.room)}…</h2></div></div>`;
  const a = AG[AGI(g.act)] || AG[0]; const url = joinUrl();
  const s = g.players.slice().sort((x, y) => y.score - x.score);
  const showT = g.timer && g.timer.total > 0 && !g.podium;
  return `<div class="tv"><div class="tvmain"><div class="tvhead"><div class="logo" style="font-size:28px">English Club <i>LIVE</i> 🎄</div><div class="sp"></div><div class="chip" style="font-size:20px">${a.e} ${esc(a.n)}</div>${g.act !== "join" ? `<div class="tvqr"><div class="qr">${qrSvg(url)}</div><div><small>Join</small><b>${esc(L.room)}</b></div></div>` : ""}</div>
${g.ann ? `<div class="annb" style="font-size:28px">📣 ${esc(g.ann)}</div>` : ""}
<div class="tvstage">${g.podium ? podiumHtml(g).split('<div class="card"><div class="kicker">Ranking')[0] : tvStage(g)}</div></div>
<aside class="tvside">${showT ? timerBox(null, false, true) : ""}<div class="card"><div class="kicker">Scoreboard</div>${s.map((p, k) => `<div class="tvrow"><b>${["🥇", "🥈", "🥉"][k] || k + 1}</b><span>${esc(p.name)}</span><b class="tvsc">${p.score}</b></div>`).join("") || '<p class="muted">Waiting…</p>'}</div>
${g.pf && g.pf.length ? `<div class="card"><div class="kicker">Latest points</div>${g.pf.slice(0, 4).map(x => `<div class="pfr"><b class="${x.d > 0 ? "pos" : "neg"}">${x.d > 0 ? "+" : ""}${x.d}</b><span><b>${esc(x.n)}</b> · ${esc(x.w)}</span></div>`).join("")}</div>` : ""}
</aside></div>`;
}
function tvStage(g) {
  const a = g.act;
  if (a === "join") return `<div class="tvjoin"><div class="qr" style="width:min(42vh,420px)">${qrSvg(joinUrl())}</div><div><div class="kicker" style="font-size:22px">Scan to join</div><div class="big" style="font-size:120px;color:var(--lime);letter-spacing:.08em">${esc(L.room)}</div><p class="muted" style="font-size:22px">Write your name, choose your level… and check your secret mission 🕵️</p><div class="chips big">${g.players.map(p => `<span>${esc(p.name)}</span>`).join("")}</div></div></div>`;
  if (a === "bomb") { const B = g.bomb; if (B.phase === "boom") return `<div class="tvc"><div style="font-size:200px;line-height:1">💥</div><div class="tvbig" style="color:var(--coral)">${esc(nm(B.boomId))}</div><p class="tvsub">exploded! Everybody else +1</p>${g.pen && g.pen.why && g.pen.id === B.boomId ? `<div class="tvq" style="background:linear-gradient(140deg,var(--pink),var(--sun))">😈 ${esc(g.pen.txt)}</div>` : ""}</div>`;
    if (B.phase === "live") { const hp = g.players.find(p => p.id === B.holder); return `<div class="tvc"><div class="bombe" style="font-size:200px">💣</div><div class="tvbig">${esc(nm(B.holder))}</div><div class="tvq">${esc(BOMB[B.cat][["b", "i", "a"].indexOf(hp ? hp.level : "b")])}</div><p class="tvsub">${B.passes} passes · no repeated words!</p></div>` }
    return `<div class="tvc"><div style="font-size:200px">💣</div><div class="tvbig">Pass the Bomb</div><p class="tvsub">Say a word for the category, then pass it!</p></div>` }
  if (a === "emo") { const E = g.emo;
    if (!E.n) return `<div class="tvc"><div style="font-size:180px">🍿</div><div class="tvbig">Emoji Movies</div><p class="tvsub">Which movie is it? Answer on your phone. Fastest wins!</p></div>`;
    if (E.phase === "q") return `<div class="tvcol"><div class="emobox xl">${E.q}</div><div class="tvopts">${E.opts.map((o, i) => `<div class="tc${i}"><b>${"ABCD"[i]}</b>${esc(o)}</div>`).join("")}</div><p class="tvsub">${E.answered.length}/${E.need} answered</p></div>`;
    return `<div class="tvcol"><div class="emobox xl">${E.q}</div><div class="tvprompt" style="text-align:center">🎬 ${esc(E.title)}</div><div class="tvres" style="width:100%">${tuneRes(E.res)}</div><div style="width:100%">${tuneSpotHtml(E, false)}</div></div>` }
  if (a === "spell") { const S = g.spell;
    if (!S.n) return `<div class="tvc"><div style="font-size:180px">🔊</div><div class="tvbig">Listen & Spell</div><p class="tvsub">Listen to the speaker and type the word!</p></div>`;
    if (S.phase !== "reveal") return `<div class="tvc">${EQ.replace('class="eq"', 'class="eq big"')}<div class="tvbig">Listen… 👂</div><p class="tvsub">${SPELL_LV[S.lv]} · ${S.answered.length}/${S.need} answered</p></div>`;
    return `<div class="tvcol"><div class="tvprompt" style="text-align:center;letter-spacing:.06em">🔊 ${esc(S.word)}</div><div class="tvres" style="width:100%">${spellTable(g.players, S.ans, S.word, S.res)}</div></div>` }
  if (a === "stop") { const St = g.stop;
    if (!St.n) return `<div class="tvc"><div style="font-size:180px">✋</div><div class="tvbig">Stop!</div><div class="chips big" style="justify-content:center">${STOP_CATS.map(c => `<span>${esc(c)}</span>`).join("")}</div></div>`;
    if (St.phase === "write" || St.phase === "closing") return `<div class="tvc"><div class="stopL xl">${esc(St.letter)}</div>${St.phase === "closing" ? `<div class="tvq" style="background:var(--coral);color:#fff">✋ STOP${St.stopBy ? " by " + esc(nm(St.stopBy)) : ""}!</div>` : `<div class="chips big" style="justify-content:center;margin-top:16px">${STOP_CATS.map(c => `<span>${esc(c)}</span>`).join("")}</div>`}</div>`;
    return `<div class="tvcol"><div class="row" style="width:100%;align-items:center"><div class="stopL">${esc(St.letter)}</div><div class="tvbig" style="font-size:54px">${St.phase === "done" ? "Points given ✅" : "Checking… 👀"}</div></div><div class="tvstop">${stopTable(St.subs, St.rej, St.sc, false)}</div></div>` }
  if (a === "tune") { const T = g.tune;
    if (!T.n || T.phase === "idle") return `<div class="tvc"><div style="font-size:180px">🎵</div><div class="tvbig">Name That Tune</div><p class="tvsub">Listen… and choose the song on your phone. Fastest wins!</p></div>`;
    if (T.phase === "ready") return `<div class="tvc">${EQ.replace('class="eq"', 'class="eq big"')}<div class="tvbig">Song ${T.n}</div><p class="tvsub">${TUNE_PACK[T.pack]} · get ready 🎧</p></div>`;
    if (T.phase === "listen") { const left = Math.ceil(tuneLeft(T));
      if (left > 0) return `<div class="tvc">${EQ.replace('class="eq"', 'class="eq big"')}<div class="tvbig" style="font-size:180px">${left}</div><p class="tvsub">Listen… 👂</p></div>`;
      return `<div class="tvcol"><div class="tvbig">Which song is it? ⚡</div><div class="tvopts">${T.opts.map((o, i) => `<div class="tc${i}"><b>${"ABCD"[i]}</b>${esc(o)}</div>`).join("")}</div><p class="tvsub">${T.answered.length}/${T.need} answered</p></div>` }
    return `<div class="tvcol"><div class="tvprompt" style="text-align:center">🎵 ${esc(T.song[0])}<div style="font-size:.55em;opacity:.8;margin-top:6px">${esc(T.song[1])}</div></div><div class="tvres" style="width:100%">${tuneRes(T.res)}</div><div style="width:100%">${tuneSpotHtml(T, false)}</div></div>` }
  if (a === "yn") { const Y = g.yn; if (!Y.seat) return `<div class="tvc"><div style="font-size:180px">🙊</div><div class="tvbig">Don't say YES or NO!</div></div>`;
    return `<div class="tvc"><div class="kicker" style="font-size:26px">🔥 Hot seat</div><div class="tvbig" style="color:var(--lime)">${esc(nm(Y.seat))}</div>${Y.phase === "caught" ? `<div class="tvq" style="background:var(--coral);color:#fff">🙊 CAUGHT by ${esc(nm(Y.catcher))}!</div>` : Y.phase === "survived" ? `<div class="tvq" style="background:var(--b)">🛡️ SURVIVED! +3</div>` : `<div class="tvq">Don't say YES or NO! 🙊</div>`}${Y.claim && Y.phase === "live" ? `<p class="tvsub">🚨 ${esc(nm(Y.claim))} says caught…</p>` : ""}</div>` }
  if (a === "bl") { const B = g.bl; if (!B.n) return `<div class="tvc"><div style="font-size:180px">🤥</div><div class="tvbig">Fake or Fact?</div></div>`;
    let h = `<div class="tvcol"><div class="tvprompt">${B.e} ${esc(B.q)}</div>`;
    if (B.phase === "write") h += `<p class="tvsub">✍️ Write a fake answer on your phone · ${(B.sent || []).length}/${g.players.length}</p><div class="chips big">${g.players.map(p => `<span style="${(B.sent || []).includes(p.id) ? "background:var(--lime);color:#111" : ""}">${(B.sent || []).includes(p.id) ? "✅" : "✍️"} ${esc(p.name)}</span>`).join("")}</div>`;
    if (B.phase === "vote") h += `<div class="tvopts">${B.opts.map((o, k) => `<div><b>${"ABCDEFGHIJ"[k]}</b>${esc(o.t)}</div>`).join("")}</div><p class="tvsub">🗳️ Vote for the TRUE one · ${B.votes}/${g.players.length}</p>`;
    if (B.phase === "reveal") h += `<div class="tvopts">${B.opts.map((o, k) => `<div class="${o.tr ? "truth" : ""}"><b>${"ABCDEFGHIJ"[k]}</b>${esc(o.t)} ${o.tr ? "✅" : ""}<small>${o.tr ? "THE TRUTH" : "by " + esc(o.by.map(nm).join(", "))} · ${o.nv} 🗳️</small></div>`).join("")}</div>`;
    return h + `</div>` }
  if (a === "brk") return `<div class="tvc"><div style="font-size:180px">☕</div><div class="tvbig">Break time!</div><p class="tvsub">English only… and complete your secret mission 🕵️ (+3)</p></div>`;
  if (a === "gift") { const G = g.gift; if (!G.who) return `<div class="tvc"><div style="font-size:180px">🎁</div><div class="tvbig">Worst Gift Ever</div><p class="tvsub">Say thank you like you LOVE it!</p></div>`;
    return `<div class="tvc"><div class="kicker" style="font-size:26px">A gift for ${esc(nm(G.who))}</div><div style="font-size:180px;line-height:1.1">${G.gift[0]}</div><div class="tvbig" style="font-size:64px">${esc(G.gift[1])}</div>${G.phase === "rate" ? `<p class="tvsub">👏 Rate on your phone · ${G.votes} votes</p>` : G.phase === "done" ? `<div class="tvq" style="background:var(--lime);color:#111">👏 +${G.pts} points!</div>` : ""}</div>` }
  if (a === "chat") { const C = g.chat; if (!C.round) return `<div class="tvc"><div style="font-size:180px">🗣️</div><div class="tvbig">Speed Chat</div><p class="tvsub">Talk… and sneak in your secret word!</p></div>`;
    return `<div class="tvc"><div class="kicker" style="font-size:26px">Round ${C.round} · ${C.phase === "talk" ? "Talk!" : C.phase === "guess" ? "Guess the secret word!" : "Results"}</div><div class="tvpairs">${(C.pairs || []).map(gr => `<div>${gr.map(id => esc(nm(id))).join(" ⇄ ")}</div>`).join("")}</div>${C.phase === "reveal" ? `<div class="tvres">${chatRes(C.res)}</div>` : ""}</div>` }
  if (a === "scene") { const S = g.scene; if (!S.n) return `<div class="tvc"><div style="font-size:180px">🎭</div><div class="tvbig">Christmas Improv</div></div>`;
    return `<div class="tvc" style="width:100%"><div class="kicker" style="font-size:26px">${S.phase === "prep" ? "⏳ Preparing…" : S.phase === "act" ? "🎬 ACTION!" : S.phase === "rate" ? "👏 Rate on your phone · " + S.votes + " votes" : "🎭 +" + S.pts + " each"}</div><div class="scene tvscene">${sceneCard(S).replace(/^<div class="scene">|<\/div>$/g, "")}</div></div>` }
  if (a === "end") { const M = g.mvp; return `<div style="width:100%">${M.phase === "reveal" ? `<div class="tvprompt" style="text-align:center">⭐ MVP: ${esc((M.win || []).map(nm).join(" & "))} ⭐</div>` : `<p class="tvsub">⭐ Vote for the MVP on your phone · ${M.votes}/${g.players.length}</p>`}<div class="tvmis">${misReport(g.mis || [], nm)}</div></div>` }
  return "";
}

/* ================= shell ================= */
function topBar(right) { return `<div class="top"><div class="in"><div class="logo">English Club <i>LIVE</i> 🎄</div><div class="sp"></div>${right || ""}</div></div>` }
function nav(items, cur, fn) { return `<nav class="nav"><div class="in">${items.map(([k, e, l]) => `<button class="${k === cur ? "on" : ""}" onclick="${fn}('${k}')"><b>${e}</b>${esc(l)}</button>`).join("")}</div></nav>` }
function landing() {
  const r = qs.get("room");
  return `${topBar()}<div class="snow"></div><div class="wrap landing"><div style="height:18px"></div><div class="kicker">Session 4 · Christmas edition</div>
<h1>Speak.<br>Play.<br><span>No Spanish.</span></h1>
<p class="muted" style="font-size:18px;margin:14px 0 18px">Two hours of games at home. The host runs the show; your phone shows what to do… and your secret mission. 🕵️</p>
<div class="card"><label class="f" style="margin-top:0">Room code</label><input class="in code" id="jcode" placeholder="e.g. HKXT" autocapitalize="characters" maxlength="6" value="${esc(r || L.room || "")}">
<label class="f">Your name</label><input class="in" id="jname" placeholder="Your name" maxlength="18" value="${esc(L.me ? L.me.name : "")}">
<label class="f">Your level</label><div class="seg" id="jlv">${["b", "i", "a"].map(l => `<button class="${(L.me ? L.me.level : "b") === l ? "on" : ""}" data-l="${l}" onclick="segPick(this)">${LV[l]}</button>`).join("")}</div>
<div style="height:16px"></div><button class="btn" onclick="doJoin()">Join the game 🚀</button></div>
<button class="role h" onclick="makeRoom()"><b>I'm the host 🎙️</b><span class="muted">Create a room and control every phone</span></button>
<button class="role h" onclick="tvJoin()"><b>📺 TV screen</b><span class="muted">Big screen: QR, timer, game and scoreboard (needs the room code)</span></button></div>`;
}
window.segPick = b => { [...b.parentNode.children].forEach(x => x.classList.remove("on")); b.classList.add("on") };
const roomOk = r => r.length === 4 && !!BROKERS[r[0]];
window.doJoin = () => {
  const room = $("jcode").value.toUpperCase().replace(/[^A-Z]/g, ""); if (!roomOk(room)) return toast("Check the code (4 letters)");
  const name = $("jname").value.trim(); if (!name) return toast("Write your name");
  const level = $("jlv").querySelector(".on").dataset.l;
  const same = L.room === room;
  L = { role: "player", room, me: { id: (L.me && L.me.id) || ("u" + uid()), name, level }, votes: same ? L.votes : {}, bl: same ? L.bl : null, misSkip: same ? L.misSkip : 0, confAns: same ? L.confAns : {}, penSeen: same ? L.penSeen : 0 };
  save(); history.replaceState(null, "", location.pathname + (TEST_BROKER ? "?broker=" + encodeURIComponent(TEST_BROKER) : "")); render(); connect();
};
window.tvJoin = (code) => {
  const room = (code || ($("jcode") && $("jcode").value) || "").toUpperCase().replace(/[^A-Z]/g, ""); if (!roomOk(room)) return toast("Write the room code first (4 letters)");
  L = { role: "tv", room }; save(); render(); connect(); wake();
};
window.makeRoom = () => {
  const A = "ABCDEFGHJKLMNPRSTUVWXYZ"; let r = "H"; for (let i = 0; i < 3; i++) r += A[Math.floor(Math.random() * A.length)];
  L = { role: "host", room: r }; hostInit(); save(); render(); connect(); wake();
};
function render() {
  const a = $("app"); document.body.classList.toggle("tvmode", L.role === "tv");
  if (!L.role || (L.role === "player" && !L.me) || !L.room) { a.innerHTML = landing(); return }
  a.innerHTML = L.role === "host" ? hostApp() : L.role === "tv" ? tvApp() : playerApp();
}
window.render = render; window.save = save; window.P = P; window.up = up;
window.__dev = { drop() { try { cli && cli.end(true) } catch (e) {} cli = null; setOnline(false) }, connect, awards }; // test hooks
Object.defineProperty(window, "L", { get: () => L, set: v => { L = v } });
Object.defineProperty(window, "H", { get: () => H });
/* ?room=XXXX&tv=1 opens the TV screen directly */
if (qs.get("tv") && qs.get("room")) { const r = qs.get("room").toUpperCase(); if (roomOk(r) && !(L.role === "tv" && L.room === r)) { L = { role: "tv", room: r }; save() } }
if (L.role === "host" && L.room) hostInit();
render();
if (L.role && L.room && (L.role !== "player" || L.me)) { connect(); wake() }
}
