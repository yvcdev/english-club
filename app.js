/* English Club · Session 3 LIVE — host-driven, synced over a public MQTT broker. Nothing is stored server-side except
   short-lived retained messages, which the host wipes with "End session". */
{
const VER = 1;
const BROKERS = { H: "wss://broker.hivemq.com:8884/mqtt", E: "wss://broker.emqx.io:8084/mqtt" };
const PFX = "yvc-englishclub-s3";
const KEY = "ec3live_v1";
const qs = new URLSearchParams(location.search);
const TEST_BROKER = qs.get("broker"); // for local testing only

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
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2200) }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p || 40) } catch (e) {} };
let actx = null;
function beep(n) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); for (let k = 0; k < (n || 3); k++) { const d = k * .25, o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(.25, actx.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d + .22); o.start(actx.currentTime + d); o.stop(actx.currentTime + d + .23) } } catch (e) {} }
document.addEventListener("click", () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume() } catch (e) {} }, { once: true });

/* ---------------- dialogs ---------------- */
let mCb = null;
window.mClose = () => { $("modal").classList.remove("on"); mCb = null };
window.mOk = () => { const cb = mCb; const i = $("mIn"); const v = i ? i.value : true; mClose(); cb && cb(v) };
function ask(title, cb, ph, val) { mCb = cb; $("sheet").innerHTML = `<h3 style="font-size:24px;margin-bottom:12px">${esc(title)}</h3><input class="in" id="mIn" placeholder="${esc(ph || "")}" value="${esc(val || "")}" maxlength="140" autocomplete="off"><div class="row" style="margin-top:14px"><button class="btn alt" onclick="mClose()">Cancel</button><button class="btn" onclick="mOk()">OK</button></div>`; $("modal").classList.add("on"); const i = $("mIn"); i.onkeydown = e => { if (e.key === "Enter") mOk() }; setTimeout(() => i.focus(), 60) }
function sure(title, cb, yes) { mCb = cb; $("sheet").innerHTML = `<h3 style="font-size:24px;margin-bottom:16px">${esc(title)}</h3><div class="row"><button class="btn alt" onclick="mClose()">Cancel</button><button class="btn coral" onclick="mOk()">${esc(yes || "Yes")}</button></div>`; $("modal").classList.add("on") }

/* ---------------- agenda ---------------- */
const AG = [
 { id: "join", n: "Welcome & Join", at: "0:00", min: 5, t: 300,
   say: "Welcome back! Scan the QR or open the link, write your name and choose your level. Remember: English only!",
   steps: ["Show the QR code. Everyone joins; you see them appear live.", "Fix names or levels in Players if needed.", "Tap Make teams: it mixes levels automatically for later.", "Golden rule: Spanish = a random penalty sent straight to their phone 😈"],
   pts: "Everyone starts at 0" },
 { id: "bingo", n: "Human Bingo", at: "0:05", min: 15, t: 600,
   say: "Look at your phone! Walk around and ask questions. When someone says YES, write their name. First line wins!",
   steps: ["Every phone shows a different card for its level.", "Bingo claims pop up here. Tap +3 / +5 to award.", "At the end, ask 2–3 people: Tell us something surprising you learned."],
   pts: "First line +3 · Full card +5" },
 { id: "imp", n: "Impostor", at: "0:20", min: 22, t: 0,
   say: "Everybody gets a secret place on the phone… except one person: the impostor! Ask questions and find the impostor!",
   steps: ["Tap New round: every phone gets the place, one gets IMPOSTOR.", "Players hold the box to see it. Go around: each person asks the next one a question (ideas are on their phone).", "After 2 laps tap Start vote. Everybody votes on the phone.", "Tap Reveal. If caught, the impostor can still guess the place to win."],
   pts: "Caught: +1 to every correct voter · Survives: +3 to impostor" },
 { id: "lie", n: "Two Truths & a Lie", at: "0:42", min: 15, t: 120,
   say: "On your phone: write three things about you. Two are true, one is a lie. Mark the lie and send it. Two minutes!",
   steps: ["Start a 2-minute timer. You see who has sent their sentences.", "Tap a player to put them on stage: their 3 sentences appear on every phone.", "They read them; the group asks questions for 1 minute.", "Start vote → everybody votes 1, 2 or 3 → Reveal. Points are added automatically."],
   pts: "Speaker +1 per person fooled · Correct guess +1" },
 { id: "brk", n: "Break", at: "0:57", min: 10, t: 600,
   say: "Break time! But English only. Challenge: order your drink or snack in English.",
   steps: ["Start the 10-minute timer: it shows on every phone.", "+1 to anyone who orders in English (Players tab)."],
   pts: "Order in English +1" },
 { id: "island", n: "Desert Island", at: "1:07", min: 22, t: 300,
   say: "Your plane crashed on a desert island! Your team can save only 5 things. Discuss, choose, and defend your plan!",
   steps: ["Make teams if you haven't. Each phone shows its team and teammates.", "5 minutes: teams rank their top 5 on one phone.", "Each team presents; every person explains one item.", "Start vote (nobody can vote for their own team) → Reveal. Winners get +3 each."],
   pts: "Presenting +2 each · Best plan +3 each" },
 { id: "jam", n: "Just a Minute", at: "1:29", min: 16, t: 0,
   say: "You get a topic on the screen. Talk without stopping! If you stop for 3 seconds, anybody can press CHALLENGE and steal the topic!",
   steps: ["Tap a speaker: a topic for their level appears on every phone with the timer (30s / 45s / 60s).", "Tap Start. Challenges appear here with the name of who pressed first.", "Tap Give the floor to pass the topic (the clock keeps running).", "When time's up, tap +2 for whoever is speaking."],
   pts: "Finish your time +2 · Good challenge +2" },
 { id: "mlt", n: "Most Likely To", at: "1:45", min: 10, t: 30,
   say: "A question appears on your phone. Vote for one person! The winner has 30 seconds to defend themselves!",
   steps: ["Tap New question: it appears on every phone and voting opens.", "Tap Reveal when most have voted: the winner shows on every screen.", "Start the 30s timer: Why me? Fast rhythm, 6–8 questions."],
   pts: "Good defense +1" },
 { id: "end", n: "MVP & Awards", at: "1:55", min: 5, t: 0,
   say: "Thank you everybody! Vote for tonight's MVP on your phone… not yourself!",
   steps: ["Voting opens automatically on every phone.", "Tap Reveal MVP (+5). The final ranking shows on every phone.", "Awards: Best Impostor, Best Liar, Best Island Plan, Brave Beginner, Spanish Criminal of the Night.", "Ask: What new word did you learn today? Then tap End session in Tools."],
   pts: "MVP +5" }
];
const AGI = id => AG.findIndex(a => a.id === id);
const AWARDS = ["🕵️ Best Impostor", "🤥 Best Liar", "🏝️ Best Island Plan", "💪 Brave Beginner", "😈 Spanish Criminal of the Night", "⭐ MVP"];

/* ---------------- MQTT ---------------- */
let cli = null, online = false;
const T = s => `${PFX}/${L.room}/${s}`;
function brokerFor(room) { return TEST_BROKER || BROKERS[(room || "H")[0]] || BROKERS.H }
function connect() {
  if (cli) { try { cli.end(true) } catch (e) {} cli = null }
  if (!window.mqtt) { setOnline(false); return }
  cli = mqtt.connect(brokerFor(L.room), { clientId: "ec3_" + uid(), keepalive: 30, reconnectPeriod: 2000, connectTimeout: 8000, clean: true });
  cli.on("connect", () => {
    setOnline(true);
    if (L.role === "host") { cli.subscribe(T("up")); pushAll(true) }
    else { cli.subscribe(T("s")); cli.subscribe(T("p/" + L.me.id)); sendJoin() }
  });
  cli.on("close", () => setOnline(false));
  cli.on("offline", () => setOnline(false));
  cli.on("error", () => setOnline(false));
  cli.on("message", (topic, buf) => {
    let m = null; const s = buf.toString(); if (!s) { if (topic.endsWith("/s") && L.role === "player") { P.pub = null; render() } return }
    try { m = JSON.parse(s) } catch (e) { return }
    if (L.role === "host") { if (topic === T("up")) hostIn(m) }
    else if (topic === T("s")) playerPub(m); else playerPriv(m);
  });
}
function setOnline(v) { online = v; const d = $("dot"); if (d) { d.className = "dot " + (v ? "ok" : "off"); d.title = v ? "Connected" : "Reconnecting…" } }
const pub = (t, obj, retain) => { if (cli && online) cli.publish(T(t), obj === "" ? "" : JSON.stringify(obj), { qos: 1, retain: !!retain }) };

/* ================= HOST ================= */
let H = null; // host state (L.h)
function hostInit() {
  if (!L.h) L.h = { act: "join", players: [], timer: { run: false, left: 300, total: 300, at: 0 }, ann: "", teams: 0, imp: { round: 0, phase: "idle" }, lie: { phase: "idle", subs: {} }, jam: {}, mlt: { phase: "idle", n: 0 }, island: { phase: "idle" }, mvp: { phase: "vote" }, votes: {}, feed: [], pen: null, tab: "run" };
  H = L.h;
}
function hostPublic() {
  const pl = H.players.map(p => ({ id: p.id, name: p.name, level: p.level, score: p.score, team: p.team || 0 }));
  const vc = k => Object.keys(H.votes[k] || {}).length;
  const o = { v: VER, act: H.act, players: pl, timer: H.timer, ann: H.ann, teams: H.teams, pen: H.pen, sent: Date.now() };
  o.imp = { round: H.imp.round, phase: H.imp.phase, votes: vc("imp" + H.imp.round) };
  if (H.imp.phase === "reveal") Object.assign(o.imp, { word: H.imp.word, impId: H.imp.impId, tally: tally("imp" + H.imp.round), caught: H.imp.caught });
  const lk = "lie_" + (H.lie.speaker || "") + "_" + (H.lie.n || 0);
  o.lie = { phase: H.lie.phase, speaker: H.lie.speaker, s: H.lie.speaker && H.lie.subs[H.lie.speaker] ? H.lie.subs[H.lie.speaker].s : null, sent: Object.keys(H.lie.subs), votes: vc(lk), key: lk };
  if (H.lie.phase === "reveal") Object.assign(o.lie, { x: H.lie.subs[H.lie.speaker].x, tally: tally(lk) });
  o.jam = H.jam;
  o.mlt = { phase: H.mlt.phase, q: H.mlt.q, n: H.mlt.n, votes: vc("mlt" + H.mlt.n) };
  if (H.mlt.phase === "reveal") Object.assign(o.mlt, { tally: tally("mlt" + H.mlt.n), win: H.mlt.win });
  o.island = { phase: H.island.phase, votes: vc("island") };
  if (H.island.phase === "reveal") Object.assign(o.island, { tally: tally("island"), win: H.island.win });
  o.mvp = { phase: H.mvp.phase, votes: vc("mvp") };
  if (H.mvp.phase === "reveal") Object.assign(o.mvp, { tally: tally("mvp"), win: H.mvp.win });
  return o;
}
function tally(k) { const t = {}; Object.values(H.votes[k] || {}).forEach(c => { t[c] = (t[c] || 0) + 1 }); return t }
let pubT = null;
function pushAll(now) { save(); clearTimeout(pubT); const f = () => pub("s", hostPublic(), true); now ? f() : pubT = setTimeout(f, 120) }
function hset(fn) { fn(); pushAll(); render() }
const P_ = id => H.players.find(p => p.id === id);
const nm = id => { const p = (L.role === "host" ? H.players : (P.pub ? P.pub.players : [])).find(x => x.id === id); return p ? p.name : "?" };
function feed(txt, kind, id) { H.feed.unshift({ txt, kind, id, at: Date.now() }); H.feed = H.feed.slice(0, 25) }
function hostIn(m) {
  if (!m || !m.id) return;
  if (m.t === "join") {
    let p = P_(m.id);
    if (!p) { p = { id: m.id, name: String(m.name || "Player").slice(0, 18), level: LV[m.level] ? m.level : "b", score: 0, team: 0 }; H.players.push(p); toast("👋 " + p.name + " joined"); buzz(30) }
    else { p.name = String(m.name || p.name).slice(0, 18); if (LV[m.level]) p.level = m.level }
    pushAll(); sendPriv(p.id); render(); return;
  }
  const p = P_(m.id); if (!p) return;
  if (m.t === "vote") { if (!H.votes[m.k]) H.votes[m.k] = {}; if (!openVote(m.k)) return; H.votes[m.k][m.id] = m.c; pushAll(); render(); return }
  if (m.t === "bingo") { feed(`🎯 ${p.name}: ${m.full ? "FULL CARD!" : "BINGO line!"}`, m.full ? "full" : "line", p.id); toast("🎯 BINGO — " + p.name); beep(2); buzz([80, 60, 80]); save(); render(); return }
  if (m.t === "lie") { if (!Array.isArray(m.s) || m.s.length !== 3) return; H.lie.subs[m.id] = { s: m.s.map(x => String(x).slice(0, 140)), x: +m.x || 0 }; pushAll(); render(); return }
  if (m.t === "chal") { if (H.act !== "jam" || !H.jam.speaker || m.id === H.jam.speaker) return; if (H.jam.chal && Date.now() - H.jam.chalAt < 4000) return; H.jam.chal = m.id; H.jam.chalAt = Date.now(); feed(`✋ ${p.name} challenged!`, "chal", p.id); beep(1); buzz([60, 40, 60]); pushAll(); render(); return }
}
function openVote(k) {
  if (k === "imp" + H.imp.round) return H.imp.phase === "vote";
  if (k.startsWith("lie_")) return H.lie.phase === "vote" && k === "lie_" + H.lie.speaker + "_" + H.lie.n;
  if (k === "mlt" + H.mlt.n) return H.mlt.phase === "vote";
  if (k === "island") return H.island.phase === "vote";
  if (k === "mvp") return H.mvp.phase === "vote";
  return false;
}
function privFor(id) {
  const o = { v: VER };
  if (H.imp.round && H.imp.ids && H.imp.ids.includes(id)) o.imp = { round: H.imp.round, isImp: id === H.imp.impId, word: id === H.imp.impId ? null : H.imp.word };
  if (H.privPen && H.privPen[id]) o.pen = H.privPen[id];
  return o;
}
function sendPriv(id) {
  if (L.me && id === L.me.id) { hostSelfPriv(); return }
  const o = { v: VER };
  if (H.imp.round && H.imp.ids && H.imp.ids.includes(id)) o.imp = { round: H.imp.round, isImp: id === H.imp.impId, word: id === H.imp.impId ? null : H.imp.word };
  if (H.privPen && H.privPen[id]) o.pen = H.privPen[id];
  pub("p/" + id, o, true);
}
function hostSelfPriv() { const o = privFor(L.me.id); if (o.pen && o.pen.at !== L.penSeen) { L.penSeen = o.pen.at; save(); setTimeout(() => showPen(o.pen.txt, true), 50) } }
/* timer (host owns it) */
let hTick = null;
function tLeft(t) { return t.run ? Math.max(0, t.left - (Date.now() - t.at) / 1000) : t.left }
function hT(cmd, s) {
  const t = H.timer;
  if (cmd === "set") { t.total = t.left = s; t.run = false; t.at = Date.now() }
  if (cmd === "go") { if (t.run) { t.left = tLeft(t); t.run = false } else if (t.left > 0) { t.run = true; t.at = Date.now() } }
  if (cmd === "reset") { t.left = t.total; t.run = false; t.at = Date.now() }
  pushAll(true); render();
}
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") };
let lastEnd = 0;
setInterval(() => {
  const t = L.role === "host" ? (H && H.timer) : (P.pub && P.pub.timer);
  const el = $("tval"); if (!t) return;
  const left = tLeft(t);
  if (el) el.textContent = fmt(left);
  const box = $("timer"); if (box) box.classList.toggle("run", !!t.run && left > 0);
  if (t.run && left <= 0 && lastEnd !== t.at) {
    lastEnd = t.at; beep(3); buzz([300, 120, 300, 120, 500]);
    if (box) { box.classList.remove("end"); void box.offsetWidth; box.classList.add("end") }
    if (L.role === "host") { t.run = false; t.left = 0; pushAll(true); render() }
  }
}, 200);
setInterval(() => { if (L.role === "host" && H && online) pushAll(true) }, 15000);

function timerBox(pre, host) {
  const t = host ? H.timer : (P.pub && P.pub.timer); if (!t) return "";
  return `<div class="timer ${t.run ? "run" : ""}" id="timer"><div class="t" id="tval">${fmt(tLeft(t))}</div><div class="sp"></div>${host ? `<button class="btn sm" onclick="hT('go')">${t.run ? "Pause" : "Start"}</button><button class="btn sm alt" onclick="hT('reset')">↺</button>` : `<span class="small muted">${t.run ? "⏱️ running" : "paused"}</span>`}</div>
${host ? `<div class="presets">${(pre || [30, 60, 120, 300]).map(s => `<button onclick="hT('set',${s})">${s < 60 ? s + "s" : (s % 60 ? fmt(s) : s / 60 + " min")}</button>`).join("")}</div>` : ""}`;
}

/* host actions */
const HA = {
  go(i) { if (i < 0 || i >= AG.length) return; H.act = AG[i].id; const a = AG[i]; if (a.t) { H.timer = { run: false, left: a.t, total: a.t, at: Date.now() } }
    if (a.id === "end" && H.mvp.phase !== "reveal") H.mvp.phase = "vote";
    pushAll(true); render(); window.scrollTo(0, 0); },
  teams() {
    const n = H.players.length; if (n < 2) return toast("Wait for more players");
    const nt = Math.max(2, Math.round(n / 3));
    const byLv = ["a", "i", "b"].flatMap(l => shuffle(H.players.filter(p => p.level === l)));
    byLv.forEach((p, k) => { const r = Math.floor(k / nt), c = k % nt; p.team = 1 + (r % 2 ? nt - 1 - c : c) });
    H.teams = nt; pushAll(); render(); toast(nt + " teams ready");
  },
  impNew() {
    const ids = H.players.map(p => p.id); if (ids.length < 3) return toast("Need at least 3 players");
    H.imp.round = (H.imp.round || 0) + 1;
    const used = H.imp.used || []; const pool = IMP.filter(w => !used.includes(w[1])); const w = pick(pool.length ? pool : IMP);
    H.imp.used = used.concat(w[1]); H.imp.word = w; H.imp.impId = pick(ids); H.imp.ids = ids; H.imp.phase = "play"; H.imp.caught = null; H.imp.peek = false;
    ids.forEach(sendPriv); pushAll(); render(); toast("Round " + H.imp.round + " sent to " + ids.length + " phones");
  },
  impVote() { H.imp.phase = "vote"; H.votes["imp" + H.imp.round] = {}; pushAll(); render() },
  impReveal() {
    const k = "imp" + H.imp.round, t = tally(k); let top = null, max = 0, tie = false;
    Object.entries(t).forEach(([id, c]) => { if (c > max) { max = c; top = id; tie = false } else if (c === max) tie = true });
    const caught = !tie && top === H.imp.impId; H.imp.caught = caught; H.imp.phase = "reveal";
    if (caught) Object.entries(H.votes[k] || {}).forEach(([v, c]) => { if (c === H.imp.impId) { const p = P_(v); if (p) p.score += 1 } });
    else { const p = P_(H.imp.impId); if (p) p.score += 3 }
    pushAll(); render();
  },
  impGuess() { const p = P_(H.imp.impId); if (p) { p.score += 3; toast("+3 " + p.name) } pushAll(); render() },
  lieStage(id) { if (!H.lie.subs[id]) return toast(nm(id) + " hasn't sent yet"); H.lie.speaker = id; H.lie.n = (H.lie.n || 0) + 1; H.lie.phase = "stage"; H.lie.done = H.lie.done || []; pushAll(); render() },
  lieVote() { H.lie.phase = "vote"; pushAll(); render() },
  lieReveal() {
    const k = "lie_" + H.lie.speaker + "_" + H.lie.n, x = H.lie.subs[H.lie.speaker].x; let fooled = 0;
    Object.entries(H.votes[k] || {}).forEach(([v, c]) => { const p = P_(v); if (!p) return; if (+c === x) p.score += 1; else fooled++ });
    const sp = P_(H.lie.speaker); if (sp) sp.score += fooled;
    H.lie.phase = "reveal"; H.lie.fooled = fooled; H.lie.done = (H.lie.done || []).concat(H.lie.speaker); pushAll(); render();
  },
  jamSpk(id) { const p = P_(id); if (!p) return; const sec = JAMT[p.level]; H.jam = { speaker: id, topic: pick(JAM[p.level]), sec, chal: null, chalAt: 0, orig: id }; H.timer = { run: false, left: sec, total: sec, at: Date.now() }; pushAll(); render() },
  jamTopic() { const p = P_(H.jam.speaker); if (!p) return; H.jam.topic = pick(JAM[p.level]); pushAll(); render() },
  jamFloor() { if (!H.jam.chal) return; H.jam.speaker = H.jam.chal; H.jam.chal = null; pushAll(); render() },
  jamNoChal() { H.jam.chal = null; pushAll(); render() },
  mltNew() { H.mlt.bag = (H.mlt.bag && H.mlt.bag.length) ? H.mlt.bag : shuffle(MLT); H.mlt.q = H.mlt.bag.pop(); H.mlt.n = (H.mlt.n || 0) + 1; H.mlt.phase = "vote"; H.mlt.win = null; H.votes["mlt" + H.mlt.n] = {}; H.timer = { run: false, left: 30, total: 30, at: Date.now() }; pushAll(); render() },
  mltReveal() { const t = tally("mlt" + H.mlt.n); const top = Object.entries(t).sort((a, b) => b[1] - a[1]); H.mlt.win = top.length ? top.filter(x => x[1] === top[0][1]).map(x => x[0]) : []; H.mlt.phase = "reveal"; pushAll(); render() },
  islVote() { if (!H.teams) return toast("Make teams first"); H.island.phase = "vote"; H.votes.island = {}; pushAll(); render() },
  islReveal() { const t = tally("island"); const top = Object.entries(t).sort((a, b) => b[1] - a[1]); const win = top.length ? top.filter(x => x[1] === top[0][1]).map(x => +x[0]) : []; H.island.win = win; H.island.phase = "reveal"; H.players.forEach(p => { if (win.includes(p.team)) p.score += 3 }); pushAll(); render() },
  islReset() { H.island = { phase: "idle" }; H.votes.island = {}; pushAll(); render() },
  mvpReveal() { const t = tally("mvp"); const top = Object.entries(t).sort((a, b) => b[1] - a[1]); const win = top.length ? top.filter(x => x[1] === top[0][1]).map(x => x[0]) : []; H.mvp.win = win; H.mvp.phase = "reveal"; win.forEach(id => { const p = P_(id); if (p) p.score += 5 }); pushAll(); render() },
  mvpReopen() { H.mvp = { phase: "vote" }; H.votes.mvp = {}; pushAll(); render() },
  sc(id, d) { const p = P_(id); if (!p) return; p.score += d; pushAll(); render(); if (d > 0) toast(`+${d} ${p.name}`) },
  pen(id) { const p = P_(id); if (!p) return; H.penUsed = H.penUsed || []; let pool = PEN[p.level].filter(x => !H.penUsed.includes(x)); if (!pool.length) { H.penUsed = H.penUsed.filter(x => !PEN[p.level].includes(x)); pool = PEN[p.level] } const txt = pick(pool); H.penUsed.push(txt); H.pen = { id, name: p.name, txt, at: Date.now() }; H.privPen = H.privPen || {}; H.privPen[id] = { txt, at: H.pen.at }; sendPriv(id); pushAll(); render(); toast("😈 Sent to " + p.name) },
  penClear() { H.pen = null; pushAll(); render() },
  lv(id) { const p = P_(id); const o = ["b", "i", "a"]; p.level = o[(o.indexOf(p.level) + 1) % 3]; pushAll(); render() },
  team(id) { const p = P_(id); if (!H.teams) return; p.team = (p.team % H.teams) + 1; pushAll(); render() },
  rename(id) { const p = P_(id); ask("Name", v => { if (v && v.trim()) { p.name = v.trim().slice(0, 18); pushAll(); render() } }, "", p.name) },
  kick(id) { sure("Remove " + nm(id) + "?", () => { H.players = H.players.filter(p => p.id !== id); pushAll(); render() }, "Remove") },
  ann() { ask("Message for everyone's screen", v => { H.ann = (v || "").trim().slice(0, 140); pushAll(); render() }, "e.g. 5 more minutes!", H.ann) },
  annClear() { H.ann = ""; pushAll(); render() },
  resetScores() { sure("Reset all scores?", () => { H.players.forEach(p => p.score = 0); pushAll(); render() }, "Reset") },
  end() { sure("End session? Every phone is disconnected and the room is wiped.", () => { pub("s", "", true); (H.players || []).forEach(p => pub("p/" + p.id, "", true)); setTimeout(() => { L = {}; save(); location.href = location.pathname }, 600) }, "End session") },
  addManual() { ask("Player name", v => { if (!v || !v.trim()) return; H.players.push({ id: "m_" + uid(), name: v.trim().slice(0, 18), level: "b", score: 0, team: 0 }); pushAll(); render() }, "Name") },
  tab(k) { H.tab = k; save(); render(); window.scrollTo(0, 0) }
};
window.HA = HA; window.hT = hT;

function hostApp() {
  const tab = H.tab || "run";
  const body = { run: hRun, me: hMe, players: hPlayers, tools: hTools }[tab]();
  return `${topBar(`<button class="chip" onclick="HA.tab('tools')">🔑 ${esc(L.room)}</button>`)}<div class="wrap">${body}</div><button class="penfab" onclick="penSheet()" aria-label="Penalty">😈</button>${nav([["run", "🎬", "Run"], ["me", "🎮", "I play"], ["players", "🏆", "Players · " + H.players.length], ["tools", "🧰", "Tools"]], tab, "HA.tab")}`;
}
function hRun() {
  const i = AGI(H.act), a = AG[i];
  return `<div class="agenda">${AG.map((x, k) => `<button class="${k === i ? "on" : ""} ${k < i ? "done" : ""}" onclick="HA.go(${k})"><small>${x.at} · ${x.min}′</small><span>${esc(x.n)}</span></button>`).join("")}</div>
${H.ann ? `<div class="annb">📣 ${esc(H.ann)} <button class="chip" onclick="HA.annClear()">Hide</button></div>` : ""}
<div class="card hero"><div class="kicker" style="color:#fff">${a.at} · ${a.min} min · LIVE on ${H.players.length} phones</div><h2 style="font-size:34px">${esc(a.n)}</h2></div>
<div class="say">“${esc(a.say)}”</div>
${timerBox(timerPresets(a.id), true)}
${hostCtl(a.id)}
<details class="card"><summary><b>Step by step</b> <span class="muted small">· ${esc(a.pts)}</span></summary><ol class="steps">${a.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol></details>
<div class="row"><button class="btn alt" onclick="HA.go(${i - 1})" ${i === 0 ? "disabled style='opacity:.4'" : ""}>← Back</button><button class="btn" onclick="HA.go(${i + 1})" ${i === AG.length - 1 ? "disabled style='opacity:.4'" : ""}>Next →</button></div>`;
}
function timerPresets(id) { return { join: [180, 300], bingo: [480, 600], imp: [60, 90, 120], lie: [60, 120], brk: [300, 600], island: [300, 420, 600], jam: [30, 45, 60], mlt: [20, 30], end: [60] }[id] }
function hMe() {
  if (!L.me) return `<div class="card hero"><div class="kicker" style="color:#fff">Host + player</div><h2>Play too 🎮</h2><p style="margin:6px 0 0;opacity:.92">Join the games from this same phone: you get your bingo card, your impostor word, and you can vote.</p></div>
<div class="card"><label class="f" style="margin-top:0">Your name</label><input class="in" id="hmName" maxlength="18" placeholder="Your name"><label class="f">Your level</label><div class="seg" id="hmLv">${["b", "i", "a"].map(l => `<button class="${l === "a" ? "on" : ""}" data-l="${l}" onclick="segPick(this)">${LV[l]}</button>`).join("")}</div><div style="height:16px"></div><button class="btn" onclick="hostJoin()">Add me as a player</button></div>`;
  P.pub = hostPublic(); P.priv = privFor(L.me.id);
  const g = P.pub, me = g.players.find(p => p.id === L.me.id);
  if (!me) return `<div class="card center"><p>You were removed from the players.</p><button class="btn" onclick="L.me=null;save();render()">Join again</button></div>`;
  const head = `<div class="row" style="gap:10px;margin-bottom:6px"><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:21px;font-family:var(--fd)">${esc(me.name)} <span class="small muted">(you)</span></div><div class="small muted">${lvTag(me.level)} ${me.team ? `<span class="chip" style="padding:2px 10px">Team ${me.team}</span>` : ""}</div></div><div class="scorebig">${me.score}<small>pts</small></div></div>`;
  L.me.level = me.level;
  return head + `<p class="small muted" style="margin:0 0 6px">🙈 Don't open Peek answer while you play!</p>` + pNow(g, me);
}
window.hostJoin = () => { const name = $("hmName").value.trim(); if (!name) return toast("Write your name"); const level = $("hmLv").querySelector(".on").dataset.l;
  L.me = { id: "host_" + uid(), name, level }; L.bingo = {}; L.votes = {}; L.island = []; L.lie = null;
  H.players.push({ id: L.me.id, name, level, score: 0, team: 0 }); pushAll(); render(); toast("You're in! 🎮") };
window.penSheet = () => { mCb = null; $("sheet").innerHTML = `<h3 style="font-size:26px;margin-bottom:4px">😈 Who spoke Spanish?</h3><p class="muted" style="margin:0 0 10px">A random penalty for their level pops up on every phone.</p><div class="pgrid" style="max-height:55vh;overflow:auto">${H.players.map(p => `<button class="pbtn" onclick="mClose();HA.pen('${p.id}')">${esc(p.name)}<br>${lvTag(p.level)}</button>`).join("") || '<p class="muted">No players yet.</p>'}</div><div style="height:12px"></div><button class="btn alt" onclick="mClose()">Cancel</button>`; $("modal").classList.add("on") };
function playerPicker(fn, sel, filt) {
  const ps = H.players.filter(filt || (() => true));
  if (!ps.length) return `<p class="muted">No players yet.</p>`;
  return `<div class="pgrid">${ps.map(p => `<button class="pbtn ${sel && sel(p) ? "on" : ""}" onclick="${fn}('${p.id}')">${esc(p.name)}<br>${lvTag(p.level)}</button>`).join("")}</div>`;
}
function voteBar(k, label) { const n = Object.keys(H.votes[k] || {}).length; return `<div class="pts" style="color:var(--sky);background:rgba(111,211,255,.12)">🗳️ ${n} / ${H.players.length} voted ${label || ""}</div>` }
function tallyList(t) { const rows = Object.entries(t || {}).sort((a, b) => b[1] - a[1]); if (!rows.length) return `<p class="muted">No votes.</p>`; const max = rows[0][1]; return rows.map(([id, c]) => `<div class="mvp"><span style="min-width:96px;font-weight:700">${esc(isNaN(id) ? nm(id) : "Team " + id)}</span><div class="bar"><i style="width:${c / max * 100}%"></i></div><b>${c}</b></div>`).join("") }
function hostCtl(id) {
  if (id === "join") {
    const url = joinUrl();
    return `<div class="card center"><div class="kicker">Scan to join · code</div><div class="big" style="font-size:56px;color:var(--lime);letter-spacing:.08em">${esc(L.room)}</div><div class="qr" id="qr">${qrSvg(url)}</div><p class="small muted" style="word-break:break-all">${esc(url)}</p><button class="btn sm alt" onclick="copyLink()">Copy link</button></div>
<div class="card"><div class="kicker">In the room · ${H.players.length}</div>${H.players.length ? H.players.map(p => `<div class="mvp"><span style="flex:1;font-weight:700">${esc(p.name)}</span>${lvTag(p.level)}${p.team ? `<span class="chip">T${p.team}</span>` : ""}</div>`).join("") : `<p class="muted">Waiting for players…</p>`}
<div style="height:10px"></div><button class="btn sky" onclick="HA.teams()">🔀 Make teams (mix levels)</button></div>`;
  }
  if (id === "bingo") return `<div class="card"><div class="kicker">Live claims</div>${H.feed.filter(f => f.kind === "line" || f.kind === "full").map(f => `<div class="mvp"><span style="flex:1;font-weight:700">${esc(f.txt)}</span><button class="rb p" style="width:auto;padding:0 12px" onclick="HA.sc('${f.id}',${f.kind === "full" ? 5 : 3})">+${f.kind === "full" ? 5 : 3}</button></div>`).join("") || `<p class="muted">Nobody yet… 👀</p>`}</div>`;
  if (id === "imp") {
    const I = H.imp, k = "imp" + I.round;
    return `<div class="card"><div class="row"><div><div class="kicker">Round</div><div class="big" style="font-size:40px">${I.round || "–"}</div></div><button class="btn" style="flex:1.4" onclick="HA.impNew()">🎲 New round</button></div>
${I.round ? `<div class="hr"></div><div class="row"><span class="chip">${I.phase === "play" ? "🗣️ Asking questions" : I.phase === "vote" ? "🗳️ Voting" : "✅ Revealed"}</span></div><div style="height:10px"></div>
${I.phase === "play" ? `<button class="btn sky" onclick="HA.impVote()">🗳️ Start vote</button>` : ""}
${I.phase === "vote" ? voteBar(k) + `<div style="height:10px"></div><button class="btn coral" onclick="HA.impReveal()">Reveal impostor</button>` : ""}
${I.phase === "reveal" ? `<div class="center"><div class="big" style="font-size:30px">${I.word[0]} ${esc(I.word[1])}</div><p style="font-size:19px;margin:6px 0">Impostor: <b style="color:var(--coral)">${esc(nm(I.impId))}</b> · ${I.caught ? "CAUGHT 🎯" : "ESCAPED 😈 (+3)"}</p></div>${tallyList(tally(k))}${I.caught ? `<button class="btn sm alt" style="margin-top:10px" onclick="HA.impGuess()">Impostor guessed the place: +3</button>` : ""}` : ""}
${I.phase !== "reveal" ? `<div class="hr"></div><button class="btn sm alt" onclick="H.imp.peek=!H.imp.peek;render()">${I.peek ? "🙈 Hide" : "👀 Peek answer"}</button>${I.peek ? `<p style="margin:8px 0 0">${I.word[0]} <b>${esc(I.word[1])}</b> · impostor: <b style="color:var(--coral)">${esc(nm(I.impId))}</b></p>` : ""}` : ""}` : `<p class="muted" style="margin:10px 0 0">Tap New round to deal the cards to every phone.</p>`}</div>`;
  }
  if (id === "lie") {
    const Lz = H.lie, subs = Lz.subs || {}, k = "lie_" + Lz.speaker + "_" + Lz.n;
    return `<div class="card"><div class="kicker">Sent · ${Object.keys(subs).length}/${H.players.length} · tap to put on stage</div>
${playerPicker("HA.lieStage", p => p.id === Lz.speaker, null).replace(/class="pbtn/g, 'class="pbtn').replace(/<br>/g, "<br>")}
<p class="small muted">${H.players.map(p => `${subs[p.id] ? "✅" : "⏳"} ${esc(p.name)}${(Lz.done || []).includes(p.id) ? " (done)" : ""}`).join(" · ")}</p>
${Lz.speaker && subs[Lz.speaker] ? `<div class="hr"></div><div class="kicker">On stage: ${esc(nm(Lz.speaker))}</div>${subs[Lz.speaker].s.map((s, j) => `<div class="phr" style="${Lz.phase === "reveal" && j === subs[Lz.speaker].x ? "background:var(--coral);color:#fff" : ""}">${j + 1}. ${esc(s)} ${j === subs[Lz.speaker].x ? "<small>🤥 the lie (only you see this)</small>" : ""}</div>`).join("")}
${Lz.phase === "stage" ? `<button class="btn sky" onclick="HA.lieVote()">🗳️ Start vote</button>` : ""}
${Lz.phase === "vote" ? voteBar(k) + `<div style="height:10px"></div><button class="btn coral" onclick="HA.lieReveal()">Reveal the lie</button>` : ""}
${Lz.phase === "reveal" ? `<div class="pts">🤥 Fooled ${Lz.fooled} people → +${Lz.fooled} · correct voters +1</div>` : ""}` : ""}</div>`;
  }
  if (id === "island") {
    const I = H.island;
    return `<div class="card"><div class="kicker">Teams</div>${teamsHtml()}<div style="height:10px"></div><button class="btn sm alt" onclick="HA.teams()">🔀 Remake teams</button></div>
<div class="card">${I.phase === "idle" ? `<button class="btn sky" onclick="HA.islVote()">🗳️ Start vote for best plan</button>` : ""}
${I.phase === "vote" ? voteBar("island") + `<div style="height:10px"></div><button class="btn coral" onclick="HA.islReveal()">Reveal winner (+3 each)</button>` : ""}
${I.phase === "reveal" ? `<div class="kicker">Winner</div><div class="big" style="font-size:34px">🏆 Team ${I.win.join(" & ")}</div>${tallyList(tally("island"))}<div style="height:10px"></div><button class="btn sm alt" onclick="HA.islReset()">Reset vote</button>` : ""}
<p class="small muted" style="margin-top:10px">Presenting +2: use the Players tab.</p></div>`;
  }
  if (id === "jam") {
    const J = H.jam;
    const ch = J.chal ? `<div class="annb" style="background:var(--coral)">✋ ${esc(nm(J.chal))} challenged! <button class="chip" onclick="HA.jamFloor()">Give the floor</button><button class="chip" onclick="HA.jamNoChal()">No</button></div>` : "";
    return `${ch}<div class="card"><div class="kicker">Choose the speaker</div>${playerPicker("HA.jamSpk", p => p.id === J.orig)}
${J.speaker ? `<div class="hr"></div><div class="kicker">Speaking now: ${esc(nm(J.speaker))} · ${J.sec}s</div><div class="prompt lime" style="min-height:110px">${esc(J.topic)}</div><div style="height:10px"></div><div class="row"><button class="btn sm alt" onclick="HA.jamTopic()">New topic ↻</button><button class="btn sm" onclick="HA.sc('${J.speaker}',2)">+2 ${esc(nm(J.speaker))}</button></div>` : ""}</div>`;
  }
  if (id === "mlt") {
    const M = H.mlt, k = "mlt" + M.n;
    return `<div class="card">${M.q ? `<div class="prompt">${esc(M.q)}</div><div style="height:10px"></div>` : ""}
${M.phase === "vote" ? voteBar(k) + `<div style="height:10px"></div><button class="btn coral" onclick="HA.mltReveal()">Reveal 👉</button><div style="height:10px"></div>` : ""}
${M.phase === "reveal" ? `<div class="center"><div class="kicker">The group says…</div><div class="big" style="font-size:38px;color:var(--lime)">${esc((M.win || []).map(nm).join(" & ") || "Nobody")}</div><p class="muted">Start the 30s timer: Why me?</p></div>${tallyList(tally(k))}<div style="height:10px"></div>` : ""}
<button class="btn sky" onclick="HA.mltNew()">${M.q ? "Next question ↻" : "First question"}</button></div>`;
  }
  if (id === "end") {
    const M = H.mvp;
    return `<div class="card">${M.phase === "vote" ? voteBar("mvp") + `<div style="height:10px"></div><button class="btn coral" onclick="HA.mvpReveal()">⭐ Reveal MVP (+5)</button>` : `<div class="center"><div class="kicker">MVP</div><div class="big" style="font-size:42px;color:var(--sun)">⭐ ${esc((M.win || []).map(nm).join(" & ") || "—")}</div></div>${tallyList(tally("mvp"))}<div style="height:10px"></div><button class="btn sm alt" onclick="HA.mvpReopen()">Reopen vote</button>`}</div>
<div class="card"><div class="kicker">Awards</div>${AWARDS.map(x => `<div class="phr">${x}</div>`).join("")}</div>${rankHtml(H.players)}`;
  }
  if (id === "brk") return `<div class="card"><div class="kicker">Ordered in English? +1</div>${playerPicker("hBrk")}</div>`;
  return "";
}
window.hBrk = id => HA.sc(id, 1);
function teamsHtml() {
  const src = L.role === "host" ? H.players : (P.pub ? P.pub.players : []); const nt = L.role === "host" ? H.teams : (P.pub && P.pub.teams);
  if (!nt) return `<p class="muted">No teams yet.</p>`;
  let o = ""; for (let t = 1; t <= nt; t++) { const ms = src.filter(p => p.team === t); o += `<div class="mvp"><b style="min-width:70px">Team ${t}</b><span style="flex:1">${ms.map(p => esc(p.name) + " " + `<span class="lvdot ${p.level}"></span>`).join(" · ")}</span></div>` }
  return o;
}
function rankHtml(ps) { const s = ps.slice().sort((a, b) => b.score - a.score); return `<div class="card"><div class="kicker">Ranking</div>${s.map((p, k) => `<div class="mvp"><b style="width:30px">${["🥇", "🥈", "🥉"][k] || k + 1}</b><span style="flex:1;font-weight:600">${esc(p.name)}</span><b style="font-size:20px">${p.score}</b></div>`).join("") || `<p class="muted">No players.</p>`}</div>` }
function hPlayers() {
  return `<div class="card hero"><div class="kicker" style="color:#fff">Players · live</div><h2>${H.players.length ? "👑 " + esc(H.players.slice().sort((a, b) => b.score - a.score)[0].name) : "Waiting…"}</h2><p style="margin:6px 0 0;opacity:.9">Tap 😈 to send a random penalty to that phone.</p></div>
<div class="card">${H.players.map(p => `<div class="pl"><div class="nm"><button style="font-weight:700;font-size:18px;text-align:left;padding:0" onclick="HA.rename('${p.id}')">${esc(p.name)}</button><div style="margin-top:4px;display:flex;gap:6px;flex-wrap:wrap"><button class="lv ${p.level} lvbtn" onclick="HA.lv('${p.id}')">${LV[p.level]}</button>${H.teams ? `<button class="chip" style="padding:3px 10px" onclick="HA.team('${p.id}')">Team ${p.team || "–"}</button>` : ""}<button class="chip" style="padding:3px 10px" onclick="HA.kick('${p.id}')">✕</button></div></div>
<button class="rb" style="background:rgba(255,107,87,.2)" onclick="HA.pen('${p.id}')">😈</button><button class="rb" onclick="HA.sc('${p.id}',-1)">−</button><div class="sc">${p.score}</div><button class="rb p" onclick="HA.sc('${p.id}',1)">+</button></div>`).join("") || `<p class="muted">Nobody has joined yet. Share the QR from Run → Welcome.</p>`}</div>
${H.pen ? `<div class="annb" style="background:rgba(255,107,87,.18)">😈 ${esc(H.pen.name)}: ${esc(H.pen.txt)} <button class="chip" onclick="HA.penClear()">Hide</button></div>` : ""}
<button class="btn sky" onclick="HA.addManual()">➕ Add player without phone</button><div style="height:10px"></div>${rankHtml(H.players)}<button class="btn alt" onclick="HA.resetScores()">Reset scores</button>`;
}
function hTools() {
  const url = joinUrl();
  return `<div class="card center"><div class="kicker">Room</div><div class="big" style="font-size:64px;color:var(--lime);letter-spacing:.08em">${esc(L.room)}</div><div class="qr">${qrSvg(url)}</div><button class="btn sm alt" onclick="copyLink()">Copy join link</button>
<p class="small muted" style="margin-top:10px">Status: <span id="dot" class="dot ${online ? "ok" : "off"}"></span> ${online ? "connected" : "reconnecting…"}</p></div>
<div class="card"><div class="kicker">Message on every screen 📣</div><p style="margin:0 0 10px">${H.ann ? esc(H.ann) : '<span class="muted">Nothing showing.</span>'}</p><div class="row"><button class="btn sm" onclick="HA.ann()">Write message</button>${H.ann ? `<button class="btn sm alt" onclick="HA.annClear()">Hide</button>` : ""}</div></div>
<div class="card"><div class="kicker">Feed</div>${H.feed.slice(0, 10).map(f => `<div class="small" style="padding:4px 0">${esc(f.txt)}</div>`).join("") || '<p class="muted">Nothing yet.</p>'}</div>
<div class="card"><div class="kicker">End of the night</div><button class="btn coral" onclick="HA.end()">End session &amp; wipe room</button><p class="small muted">Disconnects every phone and erases the room from the server.</p></div>`;
}
function joinUrl() { return location.origin + location.pathname + "?room=" + encodeURIComponent(L.room) + (TEST_BROKER ? "&broker=" + encodeURIComponent(TEST_BROKER) : "") }
window.copyLink = () => { const u = joinUrl(); try { navigator.clipboard.writeText(u).then(() => toast("Link copied"), () => ask("Copy this link", () => {}, "", u)) } catch (e) { ask("Copy this link", () => {}, "", u) } };
function qrSvg(text) { try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) } catch (e) { return "" } }

/* ================= PLAYER ================= */
const P = { pub: null, priv: null, lastPen: 0, tab: "now" };
function sendJoin() { pub("up", { t: "join", id: L.me.id, name: L.me.name, level: L.me.level }) }
setInterval(() => { if (L.role === "player" && online && L.me && (!P.pub || !P.pub.players.some(p => p.id === L.me.id))) sendJoin() }, 5000);
const up = o => { const m = Object.assign({ id: L.me.id }, o); if (L.role === "host") hostIn(m); else pub("up", m) };
function playerPub(m) {
  const prevAct = P.pub && P.pub.act; const prevAnn = P.pub && P.pub.ann;
  P.pub = m;
  if (m.ann && m.ann !== prevAnn) buzz([50, 40, 50]);
  if (m.pen && m.pen.id !== L.me.id && m.pen.at !== L.penOther && Date.now() - m.pen.at < 60000) { L.penOther = m.pen.at; save(); setTimeout(() => showPen(m.pen.txt, false, m.pen.name), 30) }
  if (prevAct && prevAct !== m.act) { buzz(60); P.tab = "now"; window.scrollTo(0, 0) }
  const me = m.players.find(p => p.id === L.me.id); if (me && me.level !== L.me.level) { L.me.level = me.level; save() }
  if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(); else P.pending = true;
}
function playerPriv(m) {
  const prevRound = P.priv && P.priv.imp && P.priv.imp.round;
  P.priv = m;
  if (m.imp && m.imp.round !== prevRound) buzz([40, 30, 40]);
  if (m.pen && m.pen.at !== L.penSeen) { L.penSeen = m.pen.at; save(); showPen(m.pen.txt) }
  render();
}
function showPen(txt, mine, who) { if (mine === undefined) mine = true; beep(mine ? 2 : 1); buzz(mine ? [200, 100, 200] : 60); mCb = null; $("sheet").innerHTML = `<div class="center"><div style="font-size:64px">😈</div><div class="kicker">${mine ? "You spoke Spanish!" : esc(who) + " spoke Spanish!"}</div><div class="prompt pink" style="min-height:120px;font-size:clamp(24px,7vw,32px);text-align:left">${esc(txt)}</div><div style="height:14px"></div><button class="btn" onclick="mClose()">${mine ? "OK, I'll do it 😅" : "😂 Watch them do it"}</button></div>`; $("modal").classList.add("on") }
document.addEventListener("focusout", () => setTimeout(() => { if (P.pending && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) { P.pending = false; render() } }, 50));
window.PT = k => { P.tab = k; render(); window.scrollTo(0, 0) };
function playerApp() {
  const g = P.pub, me = g && g.players.find(p => p.id === L.me.id);
  const head = `<div class="row" style="gap:10px;margin-bottom:6px"><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:21px;font-family:var(--fd);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(L.me.name)}</div><div class="small muted">${lvTag(L.me.level)} ${me && me.team ? `<span class="chip" style="padding:2px 10px">Team ${me.team}</span>` : ""}</div></div><div class="scorebig">${me ? me.score : 0}<small>pts</small></div></div>`;
  let body;
  if (!g) body = `<div class="card center"><div style="font-size:52px">📡</div><h3>Connecting to room ${esc(L.room)}…</h3><p class="muted">If this takes long, check the code with the host.</p><button class="btn alt sm" onclick="leave()">Change room</button></div>`;
  else if (P.tab === "board") body = rankHtml(g.players) + (g.teams ? `<div class="card"><div class="kicker">Teams</div>${teamsHtml()}</div>` : "");
  else if (P.tab === "help") body = pHelp();
  else body = (g.ann ? `<div class="annb">📣 ${esc(g.ann)}</div>` : "") + (g.pen && Date.now() - g.pen.at < 120000 && g.pen.id !== L.me.id ? `<div class="annb" style="background:rgba(255,107,87,.18)">😈 ${esc(g.pen.name)}: ${esc(g.pen.txt)}</div>` : "") + pNow(g, me);
  return `${topBar(`<span id="dot" class="dot ${online ? "ok" : "off"}"></span><button class="chip" onclick="leave()">${esc(L.room)} ⎋</button>`)}<div class="wrap">${head}${body}</div>${nav([["now", "🎬", "Live"], ["board", "🏆", "Scores"], ["help", "💬", "Phrases"]], P.tab, "PT")}`;
}
window.leave = () => sure("Leave this room?", () => { try { cli && cli.end(true) } catch (e) {} L = { me: L.me ? { id: L.me.id, name: L.me.name, level: L.me.level } : null }; save(); location.href = location.pathname }, "Leave");
function actHead(id, sub) { const a = AG[AGI(id)]; return `<div class="card hero"><div class="kicker" style="color:#fff">Now · ${esc(a.at)}</div><h2>${esc(a.n)}</h2>${sub ? `<p style="margin:6px 0 0;opacity:.92">${sub}</p>` : ""}</div>` }
function voteGrid(k, mine, opts) {
  const my = (L.votes || {})[k];
  return `<div class="pgrid">${opts.map(o => `<button class="pbtn ${my == o.v ? "on" : ""}" onclick="vote('${k}','${o.v}')">${o.label}</button>`).join("")}</div><p class="small muted center" style="margin-top:8px">${my != null ? "✅ Vote sent · you can change it" : "Tap to vote"}</p>`;
}
window.vote = (k, c) => { L.votes = L.votes || {}; L.votes[k] = c; save(); up({ t: "vote", k, c }); buzz(25); render() };
function others(g) { return g.players.filter(p => p.id !== L.me.id) }
function pNow(g, me) {
  const a = g.act;
  if (a === "join") return actHead("join", "You're in! Wait for the host to start.") + `<div class="card"><div class="kicker">In the room · ${g.players.length}</div>${g.players.map(p => `<div class="mvp"><span style="flex:1;font-weight:600">${esc(p.name)}${p.id === L.me.id ? " (you)" : ""}</span>${lvTag(p.level)}</div>`).join("")}</div>${phraseCard(L.me.level)}`;
  if (a === "bingo") return pBingo(g);
  if (a === "imp") return pImp(g);
  if (a === "lie") return pLie(g);
  if (a === "brk") return actHead("brk", "Order your drink or snack in English! ☕") + timerBox() + `<div class="card"><div class="kicker">Try saying</div>${(L.me.level === "b" ? ["Can I have a coffee, please?", "How much is it?", "Thank you!"] : L.me.level === "i" ? ["Could I get a … with …?", "What do you recommend?", "Can I pay by card?"] : ["I'll have whatever is the most popular here.", "Is there anything without sugar?", "Describe your order like a food critic!"]).map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  if (a === "island") return pIsland(g, me);
  if (a === "jam") return pJam(g);
  if (a === "mlt") return pMlt(g);
  if (a === "end") return pEnd(g);
  return "";
}
/* bingo (local card, claims go to host) */
function myBingo() { return sshuffle(BINGO[L.me.level], seed(L.room + "|bingo|" + L.me.id)).slice(0, 9) }
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const hasLine = st => LINES.some(l => l.every(i => st[i]));
function pBingo(g) {
  const cells = myBingo(), st = (L.bingo = L.bingo || {}), n = cells.filter((c, i) => st[i]).length;
  return actHead("bingo", "Ask the question. If they say YES, tap the box and write their name. Don't show your screen!") + timerBox() + `
<div class="row" style="margin:6px 0 12px"><div class="chip">✅ ${n} / 9</div><div class="chip" style="flex:none">${n === 9 ? "🏆 FULL!" : hasLine(st) ? "🎉 BINGO!" : "3 in a line"}</div></div>
<div class="bingo">${cells.map((c, i) => `<button class="bc ${st[i] ? "on" : ""}" onclick="bTap(${i})"><em>${c[0]}</em><span>${esc(c[1])}</span><small>${st[i] ? esc(st[i]) : (L.me.level === "b" ? "“" + esc(c[2]) + "”" : "")}</small></button>`).join("")}</div>
${L.me.level !== "b" ? `<div class="card"><div class="kicker">Questions you can ask</div>${cells.map(c => `<div class="phr">${c[0]} ${esc(c[2])}</div>`).join("")}</div>` : ""}`;
}
window.bTap = i => {
  const st = L.bingo; const had = hasLine(st), full0 = Object.keys(st).length === 9;
  if (st[i]) { sure("Clear this box?", () => { delete st[i]; save(); render() }, "Clear"); return }
  ask("Who said YES?", v => { if (!v || !v.trim()) return; st[i] = v.trim().slice(0, 18); save(); render();
    if (!had && hasLine(st)) { up({ t: "bingo" }); toast("BINGO! Shout it! 🎉"); buzz([80, 60, 80]) }
    if (!full0 && [0, 1, 2, 3, 4, 5, 6, 7, 8].every(k => st[k])) { up({ t: "bingo", full: true }); toast("FULL CARD! 🏆") } }, "Their name");
};
/* impostor */
function pImp(g) {
  const I = g.imp, pv = P.priv && P.priv.imp && P.priv.imp.round === I.round ? P.priv.imp : null;
  let h = actHead("imp", I.round ? `Round ${I.round}` : "Waiting for the host to deal the cards…") + timerBox();
  if (!I.round) return h;
  if (I.phase === "play") {
    h += pv ? `<div class="reveal" id="rv" ontouchstart="rvOn(event)" ontouchend="rvOff()" ontouchcancel="rvOff()" onmousedown="rvOn(event)" onmouseup="rvOff()" onmouseleave="rvOff()" oncontextmenu="return false">${rvHidden()}</div>` : `<div class="card center"><p class="muted">You joined after the cards were dealt. Wait for the next round.</p></div>`;
    h += `<div class="card"><div class="kicker">Question ideas · ${LV[L.me.level]}</div>${IMPQ[L.me.level].map(q => `<div class="phr">${esc(q)}</div>`).join("")}</div>`;
  } else if (I.phase === "vote") {
    h += `<div class="card"><h3>Who is the impostor? 🕵️</h3>${voteGrid("imp" + I.round, null, others(g).map(p => ({ v: p.id, label: esc(p.name) })))}<p class="small muted center">${I.votes} / ${g.players.length} voted</p></div>`;
  } else {
    const isMe = I.impId === L.me.id;
    h += `<div class="reveal ${I.caught ? "show" : "imp"}" style="min-height:220px"><div><div class="emo">${I.word[0]}</div><div class="big" style="margin-top:6px">${esc(I.word[1])}</div><div style="margin-top:10px;font-size:20px;font-weight:700">Impostor: ${esc(nm(I.impId))}${isMe ? " (you!)" : ""}</div><div style="margin-top:4px;font-weight:600">${I.caught ? "CAUGHT! 🎯" : "ESCAPED! 😈"}</div></div></div>`;
  }
  return h;
}
function rvHidden() { return `<div><div class="emo">👆</div><div class="big" style="font-size:28px;margin-top:10px">Press &amp; hold</div><div class="muted">Hide your screen!</div></div>` }
window.rvOn = e => { e.preventDefault(); const pv = P.priv && P.priv.imp; const r = $("rv"); if (!pv || !r) return;
  r.innerHTML = pv.isImp ? `<div><div class="emo">🤫</div><div class="big" style="margin-top:8px">YOU ARE THE IMPOSTOR</div><div style="margin-top:8px;font-weight:600">Listen, blend in, and guess the place!</div></div>` : `<div><div class="emo">${pv.word[0]}</div><div class="big" style="margin-top:8px">${esc(pv.word[1])}</div><div style="margin-top:8px;font-weight:600">Don't say it! Ask and answer smart.</div></div>`;
  r.classList.add(pv.isImp ? "imp" : "show"); buzz(30) };
window.rvOff = () => { const r = $("rv"); if (!r) return; r.classList.remove("show", "imp"); r.innerHTML = rvHidden() };
/* two truths */
function pLie(g) {
  const Lz = g.lie, l = L.me.level; L.lie = L.lie || { s: ["", "", ""], x: -1 };
  const sent = (Lz.sent || []).includes(L.me.id);
  let h = actHead("lie", "Two truths and one lie about you.") + timerBox();
  if (Lz.speaker && Lz.s && Lz.phase !== "idle") {
    const isMe = Lz.speaker === L.me.id;
    h += `<div class="card"><div class="kicker">On stage: ${esc(nm(Lz.speaker))}${isMe ? " (you!)" : ""}</div>${Lz.s.map((s, j) => `<div class="phr" style="font-size:19px;${Lz.phase === "reveal" && j === Lz.x ? "background:var(--coral);color:#fff" : ""}">${j + 1}. ${esc(s)}${Lz.phase === "reveal" && j === Lz.x ? " 🤥" : ""}</div>`).join("")}
${Lz.phase === "stage" ? `<p class="muted center">Ask questions! Voting opens soon.</p>` : ""}
${Lz.phase === "vote" && !isMe ? `<h3 style="margin-top:10px">Which one is the lie?</h3>${voteGrid(Lz.key, null, [0, 1, 2].map(j => ({ v: j, label: `<span style="font-size:26px">${j + 1}</span>` })))}` : ""}
${Lz.phase === "vote" && isMe ? `<p class="center" style="font-weight:700">Keep a poker face 😐 · ${Lz.votes} voted</p>` : ""}
${Lz.phase === "reveal" ? `<p class="center" style="font-weight:700">${(L.votes || {})[Lz.key] != null && !isMe ? (+L.votes[Lz.key] === Lz.x ? "✅ You got it! +1" : "😵 You were fooled!") : ""}</p>` : ""}</div>`;
  }
  h += `<div class="card"><div class="kicker">My 3 sentences ${sent ? "· ✅ sent" : ""}</div>${[0, 1, 2].map(i => `<div class="row" style="margin:8px 0"><input class="in" style="font-size:16px" placeholder="Sentence ${i + 1}" value="${esc(L.lie.s[i])}" oninput="L.lie.s[${i}]=this.value;save()"><button class="rb" style="flex:none;${L.lie.x === i ? "background:var(--coral)" : ""}" onclick="L.lie.x=${i};save();render()">${L.lie.x === i ? "🤥" : "?"}</button></div>`).join("")}
<p class="small muted">Tap 🤥 next to the lie.</p><button class="btn" onclick="sendLie()">${sent ? "Update" : "Send to host"} ✈️</button></div>
<div class="card"><div class="kicker">Ideas</div>${sshuffle(LIE[l], seed(L.room + L.me.id)).slice(0, 3).map(x => `<div class="phr">💡 ${esc(x)}</div>`).join("")}<div class="kicker" style="margin-top:12px">Starters</div>${LIEF[l].map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  return h;
}
window.sendLie = () => { const s = L.lie.s.map(x => x.trim()); if (s.some(x => !x)) return toast("Write all 3 sentences"); if (L.lie.x < 0) return toast("Mark which one is the lie 🤥"); up({ t: "lie", s, x: L.lie.x }); toast("Sent! ✈️"); buzz(30) };
/* island */
function pIsland(g, me) {
  const team = me && me.team; const mates = team ? g.players.filter(p => p.team === team && p.id !== L.me.id) : [];
  const rk = (L.island = L.island || []), I = g.island;
  let h = actHead("island", team ? `You're in <b>Team ${team}</b> with ${mates.map(p => esc(p.name)).join(", ") || "…"}.` : "Wait for the host to make the teams.") + timerBox();
  if (I.phase === "vote") h += `<div class="card"><h3>Best plan? 🏆</h3><p class="small muted">Not your own team!</p>${voteGrid("island", null, Array.from({ length: g.teams || 0 }, (_, k) => k + 1).filter(t => t !== team).map(t => ({ v: t, label: `Team ${t}` })))}</div>`;
  if (I.phase === "reveal") h += `<div class="prompt lime center" style="justify-content:center;min-height:120px">🏆 Team ${esc((I.win || []).join(" & "))} wins!</div>`;
  h += `<div class="row" style="margin:10px 0 4px"><div class="chip">Your top 5: ${rk.length}/5</div><button class="btn sm alt" style="flex:none" onclick="L.island=[];save();render()">Reset</button></div>
${ISLAND_ITEMS.map((it, i) => { const p = rk.indexOf(i); return `<button class="item ${p >= 0 ? "on" : ""}" onclick="isl(${i})"><span class="rk">${p >= 0 ? p + 1 : ""}</span><span class="e">${it[0]}</span><span>${esc(it[1])}</span></button>` }).join("")}
<div class="card"><div class="kicker">Defend your plan</div>${(L.me.level === "b" ? ["We need the ___ because ___.", "It is important for ___.", "Number one is ___."] : L.me.level === "i" ? ["If we have ___, we can ___.", "First… then…", "We chose ___ instead of ___ because…"] : ["Without ___, we wouldn't survive a week.", "That's a fair point, but…", "Realistically, the ___ is useless because…"]).map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  return h;
}
window.isl = i => { const r = L.island; const p = r.indexOf(i); if (p >= 0) r.splice(p, 1); else if (r.length < 5) r.push(i); else return toast("Only 5! Remove one first."); save(); render() };
/* just a minute */
function pJam(g) {
  const J = g.jam || {}; const isMe = J.speaker === L.me.id;
  let h = actHead("jam", "Talk without stopping! A 3-second pause = CHALLENGE.");
  if (!J.speaker) return h + `<div class="card center"><p class="muted">Waiting for the host to pick a speaker…</p></div>` + phraseCard(L.me.level);
  h += `<div class="card center" style="padding:14px"><div class="kicker">${isMe ? "🎙️ YOU are speaking!" : "Speaking now"}</div><div class="big" style="font-size:36px;color:${isMe ? "var(--lime)" : "var(--ink)"}">${esc(nm(J.speaker))}</div></div>
<div class="prompt lime">${esc(J.topic)}</div><div style="height:12px"></div>${timerBox()}`;
  if (J.chal) h += `<div class="annb" style="background:var(--coral)">✋ ${esc(nm(J.chal))} challenged!</div>`;
  if (!isMe) h += `<div style="height:12px"></div><button class="btn coral" style="min-height:96px;font-size:28px;font-family:var(--fd)" onclick="chal()">✋ CHALLENGE!</button><p class="small muted center">Only if they stop for 3 seconds, repeat a lot, or say Spanish!</p>`;
  else h += `<div class="card"><div class="kicker">If you get stuck</div>${(L.me.level === "b" ? ["I think…", "For example…", "I like it because…", "Also…"] : L.me.level === "i" ? ["Another thing is…", "For example, last week…", "The best part is…", "On the other hand…"] : ["What people don't realize is…", "To put it another way…", "Let me give you an example…", "At the end of the day…"]).map(x => `<div class="phr">${esc(x)}</div>`).join("")}</div>`;
  return h;
}
window.chal = () => { up({ t: "chal" }); buzz([60, 40, 60]); toast("✋ Challenge sent!") };
/* most likely to */
function pMlt(g) {
  const M = g.mlt; let h = actHead("mlt");
  if (!M.q) return h + `<div class="card center"><p class="muted">Waiting for the first question…</p></div>`;
  h += `<div class="prompt">${esc(M.q)}</div><div style="height:12px"></div>`;
  if (M.phase === "vote") h += `<div class="card"><h3>Point at someone 👉</h3>${voteGrid("mlt" + M.n, null, g.players.map(p => ({ v: p.id, label: esc(p.name) + (p.id === L.me.id ? " (me)" : "") })))}<p class="small muted center">${M.votes} / ${g.players.length} voted</p></div>`;
  if (M.phase === "reveal") { const me = (M.win || []).includes(L.me.id); h += `<div class="card center"><div class="kicker">The group says…</div><div class="big" style="color:var(--lime)">${esc((M.win || []).map(nm).join(" & ") || "Nobody")}</div>${me ? `<p style="font-size:20px;font-weight:700">That's YOU! Defend yourself 😅</p><div class="phr">${L.me.level === "b" ? "It's (not) true because…" : L.me.level === "i" ? "Actually, I think ___ is more likely because…" : "With all due respect, the evidence points to…"}</div>` : ""}</div>${timerBox()}` }
  return h;
}
/* MVP */
function pEnd(g) {
  const M = g.mvp; let h = actHead("end", "Thank you! Vote for tonight's MVP.");
  if (M.phase === "vote") h += `<div class="card"><h3>Who was the MVP? ⭐</h3>${voteGrid("mvp", null, others(g).map(p => ({ v: p.id, label: esc(p.name) })))}<p class="small muted center">${M.votes} / ${g.players.length} voted</p></div>`;
  else h += `<div class="prompt pink center" style="justify-content:center;flex-direction:column">⭐ MVP ⭐<br>${esc((M.win || []).map(nm).join(" & "))}</div>`;
  return h + rankHtml(g.players) + `<div class="card"><div class="kicker">Tell the group</div><div class="phr">What new word or phrase did you learn today?</div></div>`;
}
function phraseCard(l) { return `<div class="card"><div class="kicker">Useful phrases · ${LV[l]}</div>${PHR[l].map(p => `<div class="phr">${esc(p[0])}<small>${esc(p[1])}</small></div>`).join("")}</div>` }
function pHelp() { const l = P.phl || L.me.level; return `<div class="tabs">${["b", "i", "a"].map(x => `<button class="${l === x ? "on" : ""}" onclick="P.phl='${x}';render()">${LV[x]}</button>`).join("")}</div>${phraseCard(l)}` }

/* ================= shell ================= */
function topBar(right) { return `<div class="top"><div class="in"><div class="logo">English Club <i>LIVE</i></div><div class="sp"></div>${right || ""}</div></div>` }
function nav(items, cur, fn) { return `<nav class="nav"><div class="in">${items.map(([k, e, l]) => `<button class="${k === cur ? "on" : ""}" onclick="${fn}('${k}')"><b>${e}</b>${esc(l)}</button>`).join("")}</div></nav>` }
function landing() {
  const r = qs.get("room");
  return `${topBar()}<div class="wrap landing"><div style="height:18px"></div><div class="kicker">Session 3 · live</div>
<h1>Speak.<br>Play.<br><span>No Spanish.</span></h1>
<p class="muted" style="font-size:18px;margin:14px 0 18px">Two hours of games with friends. The host runs the show; your phone shows what to do.</p>
<div class="card"><label class="f" style="margin-top:0">Room code</label><input class="in code" id="jcode" placeholder="e.g. HKXT" autocapitalize="characters" maxlength="6" value="${esc(r || L.room || "")}">
<label class="f">Your name</label><input class="in" id="jname" placeholder="Your name" maxlength="18" value="${esc(L.me ? L.me.name : "")}">
<label class="f">Your level</label><div class="seg" id="jlv">${["b", "i", "a"].map(l => `<button class="${(L.me ? L.me.level : "b") === l ? "on" : ""}" data-l="${l}" onclick="segPick(this)">${LV[l]}</button>`).join("")}</div>
<div style="height:16px"></div><button class="btn" onclick="doJoin()">Join the game 🚀</button></div>
<button class="role h" onclick="makeRoom()"><b>I'm the host 🎙️</b><span class="muted">Create a room and control every phone</span></button></div>`;
}
window.segPick = b => { [...b.parentNode.children].forEach(x => x.classList.remove("on")); b.classList.add("on") };
window.doJoin = () => {
  const room = $("jcode").value.toUpperCase().replace(/[^A-Z]/g, ""); if (room.length !== 4 || !BROKERS[room[0]]) return toast("Check the code (4 letters)");
  const name = $("jname").value.trim(); if (!name) return toast("Write your name");
  const level = $("jlv").querySelector(".on").dataset.l;
  const same = L.room === room;
  L = { role: "player", room, me: { id: (L.me && L.me.id) || ("u" + uid()), name, level }, bingo: same ? L.bingo : {}, votes: same ? L.votes : {}, island: same ? L.island : [], lie: same ? L.lie : null, penSeen: same ? L.penSeen : 0 };
  save(); history.replaceState(null, "", location.pathname + (TEST_BROKER ? "?broker=" + encodeURIComponent(TEST_BROKER) : "")); render(); connect();
};
window.makeRoom = () => {
  const A = "ABCDEFGHJKLMNPRSTUVWXYZ"; let r = "H"; for (let i = 0; i < 3; i++) r += A[Math.floor(Math.random() * A.length)];
  L = { role: "host", room: r }; hostInit(); save(); render(); connect();
};
function render() {
  const a = $("app");
  if (!L.role || (L.role === "player" && !L.me) || !L.room) { a.innerHTML = landing(); return }
  a.innerHTML = L.role === "host" ? hostApp() : playerApp();
}
window.render = render; window.save = save; window.P = P;
Object.defineProperty(window, "L", { get: () => L, set: v => { L = v } });
Object.defineProperty(window, "H", { get: () => H });
if (L.role === "host" && L.room) hostInit();
render();
if (L.role && L.room && (L.role === "host" || L.me)) connect();
}
