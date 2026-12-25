const C = window.CONFIG, $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// ---------- storage and sync ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
let memoryWarning = false;
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { memoryWarning = true; } };
let events = load("bass.events", []);
let offsetMs = load("bass.offset", 0);
let syncing = false;
// Clave personal del estudiante: llega en el enlace (#clave=...) y no está en el repositorio.
let studentKey = load("bass.studentKey", "");
function readKey() {
  const found = new URLSearchParams(location.hash.slice(1)).get("clave");
  if (found) { studentKey = found; save("bass.studentKey", found); }
}
readKey();

function syncNotice(text) {
  const button = el("button", { textContent: "Ingresar mi clave", onclick: () => {
    const v = prompt("Escribe la clave que te dio tu profesor:");
    if (v?.trim()) { studentKey = v.trim(); save("bass.studentKey", studentKey); pull(); }
  } });
  $("restore").replaceChildren(...(text ? [el("span", { textContent: text + " " }), button] : []));
}

// Trae todo el historial de la hoja, para que la racha sea igual en cualquier dispositivo.
async function pull() {
  if (!C.syncUrl) return;
  if (!studentKey) return syncNotice("Para ver tu racha en todos tus dispositivos, abre tu enlace personal.");
  const sentBefore = new Set(events.filter(e => e.module === "comment" && e.sent).map(e => e.id));
  try {
    const data = await (await fetch(`${C.syncUrl}?student=1&key=${encodeURIComponent(studentKey)}`, { cache: "no-store" })).json();
    if (!data.ok) return syncNotice("Tu clave no funcionó.");
    syncNotice("");
    const before = JSON.stringify(events);
    const remote = new Map(data.events.map(e => [e.id, e]));       // la copia más nueva gana
    const deleted = new Set(data.deleted);
    // Solo se quita lo que el profesor borró; lo pendiente de envío se conserva.
    events = events.filter(e => !deleted.has(e.id) && !(sentBefore.has(e.id) && !remote.has(e.id)));
    const local = new Map(events.map(e => [e.id, e]));
    for (const [id, e] of remote) {
      if (!local.has(id)) events.push({ ...e, sent: true });
      else if (local.get(id).sent) Object.assign(local.get(id), e, { sent: true });
    }
    events.sort((a, b) => a.at.localeCompare(b.at));
    save("bass.events", events);
    header();
    if (before !== JSON.stringify(events) && !$("menu").hidden && tab !== "song" && !$("menu").querySelector("details[open]")) menu();
  } catch { syncNotice(""); /* sin conexión: se usa lo guardado */ }
}

const commentsFor = (about, exercise) => events
  .filter(e => e.module === "comment" && e.about === about && e.exercise === exercise);

const commentList = list => el("div", {}, ...list.map(c =>
  el("p", { className: "comment" }, el("span", { className: "dim", textContent: c.day + " · " }), c.text)));

function commentBox(about, exercise) {
  const list = el("div", {}, commentList(commentsFor(about, exercise)));
  const input = el("textarea", { rows: 2, maxLength: 500, placeholder: "Escribe un comentario sobre este ejercicio" });
  const button = el("button", { textContent: "Guardar comentario", onclick: () => {
    const text = input.value.trim(); if (!text) return;
    record({ module: "comment", about, exercise, text });
    input.value = ""; list.replaceChildren(commentList(commentsFor(about, exercise)));
  } });
  return el("div", { className: "comments" }, list, input, button);
}

function record(data) {
  const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
              at: new Date().toISOString(), day: Core.dayKey(), sent: false, ...data };
  events.push(e); save("bass.events", events); header(); sync();
  return e;
}

async function sync() {
  const waiting = events.filter(e => !e.sent);
  const status = t => $("sync").textContent = memoryWarning ? "¡Este navegador no está guardando los datos!" : t;
  if (!C.syncUrl) return status("Guardado en este dispositivo");
  if (!waiting.length) return status("Toda la práctica se envió a tu profesor");
  if (syncing) return;
  syncing = true;
  try {
    const sent = waiting.map(e => JSON.stringify(e));
    const res = await fetch(C.syncUrl, { method: "POST", body: JSON.stringify({ key: C.writeKey, events: waiting }) });
    if (!(await res.json()).ok) throw new Error("rejected");
    // A record that changed while sending (a rating was added) stays queued.
    waiting.forEach((e, i) => e.sent = JSON.stringify(e) === sent[i]); save("bass.events", events);
    syncing = false;
    return sync();
  } catch { status(`${waiting.length} resultado(s) pendiente(s) de envío`); }
  syncing = false;
}

// ---------- header ----------
function header() {
  const today = Core.dayKey(), s = Core.streak(events, today, C.restDaysPerWeek);
  $("hello").textContent = `Hola, ${C.studentName}`;
  $("streak").textContent = `🔥 ${s.current} día${s.current === 1 ? "" : "s"}`;
  $("today").textContent = (s.doneToday ? "Hoy ya cumpliste. ¡Bien!" : "Termina un ejercicio para mantener tu racha.") + ` Récord: ${s.best}`;
  const done = new Set(events.filter(e => e.completed).map(e => e.day));
  $("week").replaceChildren(...[-6, -5, -4, -3, -2, -1, 0].map(n => {
    const d = Core.addDays(today, n);
    return el("span", { className: done.has(d) ? "on" : "", title: d,
      textContent: "DLMXJVS"[new Date(d + "T12:00").getDay()] });
  }));
}

// ---------- menus ----------
let tab = "rhythm";
function exRow(about, id, name, detail, label, onclick, extra) {
  const notes = commentsFor(about, id);
  const info = el("div", {}, el("strong", { textContent: name }), el("div", { className: "dim", textContent: detail }));
  if (notes.length) info.append(el("details", {}, el("summary", { textContent: `💬 Comentarios (${notes.length})` }), commentList(notes)));
  const buttons = el("div", { className: "row actions" });
  if (extra) buttons.append(extra);
  buttons.append(el("button", { className: "primary", textContent: label, onclick }));
  return el("div", { className: "ex" }, info, buttons);
}

// Devuelve el reproductor y el enlace, o null si no hay un enlace válido.
function video(url, title) {
  const id = ((url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  if (!id) return null;
  return [el("iframe", { src: `https://www.youtube.com/embed/${id}`, title, allowFullscreen: true,
                         allow: "encrypted-media; picture-in-picture", referrerPolicy: "strict-origin-when-cross-origin" }),
          el("a", { href: url, target: "_blank", rel: "noopener", textContent: "Abrir en YouTube", className: "dim" })];
}

function tutorial(x) {
  $("result").replaceChildren(el("h2", { textContent: "Tutorial: " + x.name }), ...video(x.video, x.name),
    el("p", { textContent: x.how }),
    el("div", { className: "row" }, el("button", { className: "primary", textContent: "Empezar", onclick: () => startBass(x) }),
                                    el("button", { textContent: "Volver", onclick: home })));
  show("result");
}

function menu() {
  const today = Core.dayKey(), box = el("div", { className: "card" });
  if (tab === "rhythm") {
    box.append(el("h2", { textContent: "Entrenador de ritmo" }),
      el("div", { className: "dim", textContent: "Escucha 4 clics y luego toca cuando una nota llegue a la línea. Si puedes, usa audífonos con cable." }));
    for (const x of C.rhythm.exercises) {
      const bpm = Core.bpmFor(events, x.id, today, C.rhythm);
      const best = Math.max(-1, ...events.filter(e => e.exercise === x.id && e.day === today && e.completed).map(e => e.score));
      box.append(exRow("rhythm", x.id, x.name, `${bpm} BPM` + (best >= 0 ? ` · mejor de hoy ${Core.grade(best)} (${best})` : ""), "Tocar", () => startRhythm(x, bpm)));
    }
  } else if (tab === "bass") {
    box.append(el("h2", { textContent: "Práctica de bajo" }),
      el("div", { className: "dim", textContent: "Ve despacio. Una nota limpia importa más que una rápida." }));
    for (const x of C.bass) {
      const done = events.some(e => e.module === "bass" && e.exercise === x.id && e.day === today && e.completed);
      const ready = !!video(x.video, x.name);
      const help = el("button", { textContent: ready ? "▶ Tutorial" : "Tutorial (pronto)", disabled: !ready, onclick: () => tutorial(x) });
      box.append(exRow("bass", x.id, (done ? "✓ " : "") + x.name, `${x.minutes} min` + (x.bpm ? ` · ${x.bpm} BPM` : ""), "Empezar", () => startBass(x), help));
    }
  } else {
    const s = C.song;
    box.append(el("h2", { textContent: s.title }));
    const player = video(s.youtube, s.title);
    if (player) box.append(...player);
    else box.append(el("p", { className: "dim", textContent: "Tu profesor todavía no ha agregado el video." }));
    box.append(el("p", { textContent: "Una nota por compás: " + s.chords.join(" · ") }));
    const speeds = el("div", { className: "row" });
    for (const [label, f] of [["Lento", .75], ["Medio", .9], ["Velocidad real", 1]]) {
      const bpm = Math.round(s.bpm * f);
      speeds.append(el("button", { className: "primary", textContent: `${label} (${bpm})`, onclick: () => startSong(bpm) }));
    }
    box.append(speeds);
    const notes = commentsFor("song", "song");
    if (notes.length) box.append(el("h2", { textContent: "Comentarios", style: "margin-top:14px" }), commentList(notes));
  }
  $("menu").replaceChildren(box);
}

function show(which) {
  for (const id of ["menu", "stage", "result"]) $(id).hidden = id !== which;
  $("nav").hidden = which === "stage";
}
function home() { show("menu"); header(); menu(); pull(); }
$("nav").onclick = e => {
  const t = e.target.dataset.tab; if (!t) return;
  tab = t; [...$("nav").children].forEach(b => b.setAttribute("aria-selected", b.dataset.tab === t));
  home();
};

// ---------- audio clock ----------
let ctx, run = null, lastRun = null;

function click(time, accent) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = accent ? 1500 : 950;
  g.gain.setValueAtTime(accent ? .5 : .3, time);
  g.gain.exponentialRampToValueAtTime(.001, time + .05);
  o.connect(g).connect(ctx.destination);
  o.start(time); o.stop(time + .06);
}

// opts: bpm, beatsPerBar, totalBeats (incl. count-in), countIn, onBeat, onFrame, onDone
async function startClock(opts) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  await ctx.resume();
  const beat = 60 / opts.bpm, start = ctx.currentTime + .25;
  const r = run = { ...opts, beat, start, next: 0, shown: -1, taps: [], wake: null };
  // Sound is scheduled slightly ahead on the audio clock so it never drifts.
  r.timer = setInterval(() => {
    while (r.next < r.totalBeats && start + r.next * beat < ctx.currentTime + .15) {
      click(start + r.next * beat, r.next % r.beatsPerBar === 0); r.next++;
    }
  }, 25);
  const frame = () => {
    if (run !== r) return;
    const now = heard(), b = Math.floor((now - start) / beat);
    if (b > r.shown && b >= 0 && b < r.totalBeats) {
      r.shown = b;
      [...$("beats").children].forEach((dot, i) => dot.className = i === b % r.beatsPerBar ? "on" + (i ? "" : " one") : "");
      r.onBeat?.(b);
    }
    r.onFrame?.(now);
    if (now > start + r.totalBeats * beat) { halt(); r.onDone(); } else r.raf = requestAnimationFrame(frame);
  };
  r.raf = requestAnimationFrame(frame);
  navigator.wakeLock?.request("screen").then(l => run === r ? r.wake = l : l.release()).catch(() => {});
  return r;
}
// The moment on the audio clock that the listener is hearing right now.
const heard = () => ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - offsetMs / 1000;

function halt() {
  if (!run) return null;
  const r = lastRun = run; run = null;
  clearInterval(r.timer); cancelAnimationFrame(r.raf); r.wake?.release();
  return r;
}

function openStage(title, info, beatsPerBar, rhythm, about, exercise) {
  show("stage");
  $("notes").replaceChildren(commentList(commentsFor(about, exercise).slice(-3)));
  $("title").textContent = title; $("info").textContent = info;
  $("big").textContent = ""; $("feedback").textContent = "";
  $("lane").hidden = $("pad").hidden = !rhythm;
  $("beats").replaceChildren(...Array.from({ length: beatsPerBar }, () => el("i")));
}

// ---------- module A ----------
async function startRhythm(x, bpm) {
  openStage(x.name, `${bpm} BPM · ${x.beats === 1 ? "toca en cada clic" : `toca una vez cada ${x.beats} clics, empezando en el naranja`}`, 4, true, "rhythm", x.id);
  const total = 4 + x.bars * 4, targetBeats = [];
  for (let b = 4; b < total; b += x.beats) targetBeats.push(b);
  const r = await startClock({
    bpm, beatsPerBar: 4, totalBeats: total,
    onBeat: b => $("big").textContent = b < 4 ? 4 - b : "",
    onFrame: now => drawLane(now),
    onDone: () => finishRhythm(true)
  });
  Object.assign(r, { x, kind: "rhythm", targets: targetBeats.map(b => r.start + b * r.beat) });
}

function drawLane(now) {
  const c = $("lane"), w = c.clientWidth, h = c.clientHeight, dpr = devicePixelRatio || 1;
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const line = w * .2, pxPerSec = (w - line) / (run.beat * 4);
  g.fillStyle = "#f1eee6"; g.fillRect(line - 2, 8, 4, h - 16);
  for (const t of run.targets || []) {
    const px = line + (t - now) * pxPerSec;
    if (px < -30 || px > w + 30) continue;
    g.beginPath(); g.arc(px, h / 2, 18, 0, 7);
    g.lineWidth = 5; g.strokeStyle = g.fillStyle = "#ffb03a";
    if (run.x.beats === 1) g.fill(); else g.stroke();          // filled = quarter, hollow = half/whole
    if (run.x.beats === 2) g.fillRect(px + 16, h / 2 - 46, 4, 46);
  }
}

function tap(stamp) {
  if (run?.kind !== "rhythm") return;
  const t = heard() - (performance.now() - stamp) / 1000;
  if (t < run.targets[0] - run.beat / 2) return;               // ignore taps during count-in
  run.taps.push(t);
  const near = run.targets.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a);
  const off = t - near, ok = Math.abs(off) <= Math.min(.25, run.beat * .45);
  $("feedback").textContent = ok ? Core.judge(off).label : "Fuera de nota";
  $("feedback").style.color = ok && Math.abs(off) <= .1 ? "var(--good)" : "var(--bad)";
}
$("pad").addEventListener("pointerdown", e => { e.preventDefault(); tap(e.timeStamp); });
addEventListener("keydown", e => {
  if (run?.kind !== "rhythm" || e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab" || e.key === "Escape") return;
  e.preventDefault(); if (!e.repeat) tap(e.timeStamp);
});

function finishRhythm(completed, stopped) {
  const r = stopped || lastRun;
  const now = heard();
  const targets = completed ? r.targets : r.targets.filter(t => t < now);
  const res = Core.scoreRun(targets, r.taps, r.beat);
  record({ module: "rhythm", exercise: r.x.id, bpm: r.bpm, completed,
           seconds: Math.round(Math.max(0, Math.min(now - r.start, r.totalBeats * r.beat))), ...res });
  if (!completed) return home();
  const tip = res.misses > res.hits ? "Cuenta en voz alta: 1, 2, 3, 4. Toca al decir el número."
    : res.extras > 2 ? "Menos toques. Espera a que la nota llegue a la línea."
    : res.meanMs < -40 ? "Te estás adelantando. Espera al clic."
    : res.meanMs > 40 ? "Vas un poco atrasado. Prepárate antes del clic."
    : res.spreadMs > 60 ? "Mueve la cabeza con el clic para afirmar el pulso." : "Estable. Esa es justo la sensación que debes mantener.";
  const up = res.score >= C.rhythm.levelUpAt ? "Mañana irá un poco más rápido. " : "";
  showResult(res.grade, `${res.score} / 100`, `${res.hits} aciertos · ${res.misses} fallos · ${res.extras} de más`, up + tip,
             () => startRhythm(r.x, r.bpm), "rhythm", r.x.id);
}

function showResult(big, line, detail, tip, again, about, exercise) {
  $("result").replaceChildren(
    el("div", { className: "big", textContent: big }),
    el("p", { textContent: line, style: "text-align:center" }),
    el("p", { className: "dim", textContent: detail, style: "text-align:center" }),
    el("p", { textContent: tip }),
    el("div", { className: "row" }, el("button", { className: "primary", textContent: "Repetir", onclick: again }),
                                    el("button", { textContent: "Volver", onclick: home })),
    commentBox(about, exercise));
  show("result");
}

// ---------- modules B and C ----------
async function startBass(x) {
  openStage(x.name, x.how, 4, false, "bass", x.id);
  const bpm = x.bpm || 60, total = Math.ceil(x.minutes * 60 / (60 / bpm) / 4) * 4;
  const r = await startClock({
    bpm, beatsPerBar: 4, totalBeats: total,
    onFrame: now => {
      const left = Math.max(0, Math.ceil(run.start + run.totalBeats * run.beat - now));
      $("big").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    },
    onDone: () => rate("bass", x.id, lastRun, "¿Cómo te fue?",
                       [["Fácil", "easy"], ["Normal", "ok"], ["Difícil", "hard"]], () => startBass(x))
  });
  Object.assign(r, { kind: "bass", x });
  lastRun = r;
}

async function startSong(bpm) {
  const s = C.song, n = s.beatsPerBar;
  openStage(s.title, `${bpm} BPM · pulsa una vez en cada tiempo naranja`, n, false, "song", "song");
  const r = await startClock({
    bpm, beatsPerBar: n, totalBeats: n * (s.chords.length * 4 + 1),   // count-in + 4 times through
    onBeat: b => {
      const bar = Math.floor(b / n) - 1;
      const [, note, where] = (bar < 0 ? String(n - b) : s.chords[bar % s.chords.length]).match(/^([^(]*)(.*)$/);
      $("big").replaceChildren(note.trim(), el("small", { textContent: where }));
      $("feedback").textContent = b >= n * s.chords.length * 4 ? "" : "Siguiente: " + s.chords[(bar + 1) % s.chords.length].split("(")[0];
    },
    onDone: () => rate("song", "song", lastRun, "¿Seguiste el clic?",
                       [["Sí, todo el tiempo", "kept"], ["Lo perdí una vez", "once"], ["Lo perdí mucho", "lost"]], () => startSong(bpm))
  });
  Object.assign(r, { kind: "song" });
  lastRun = r;
}

function rate(module, exercise, r, question, options, again) {
  const data = { module, exercise, bpm: r.bpm, completed: true, seconds: Math.round(r.totalBeats * r.beat) };
  const e = record(data);                      // saved even if he closes the page now
  $("result").replaceChildren(el("h2", { textContent: question }), el("div", { className: "row" },
    ...options.map(([label, value]) => el("button", { textContent: label, onclick: () => {
      e.rating = value; e.sent = false; save("bass.events", events); sync();
      showResult("✓", "Guardado", "", value === "hard" || value === "lost" ? "Es útil saberlo. Inténtalo otra vez, más lento, o muéstraselo a tu profesor (yo tomori)." : "Buen trabajo.", again, module, exercise);
    } }))));
  show("result");
}

// Stopping early still counts the time, so the teacher can see where he gives up.
function stop() {
  const r = halt();
  if (!r) return home();
  if (r.kind === "rhythm") return finishRhythm(false, r);
  record({ module: r.kind, exercise: r.x?.id || "song", bpm: r.bpm, completed: false,
           seconds: Math.round(Math.max(0, Math.min(heard() - r.start, r.totalBeats * r.beat))) });
  home();
}
$("stop").onclick = stop;
addEventListener("keydown", e => { if (e.key === "Escape" && run) stop(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && run) stop(); });

if ($("export")) $("export").onclick = () => {
  const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(events)], { type: "application/json" })),
                      download: `practice-${Core.dayKey()}.json` });
  a.click();
};
if ($("calib")) $("calib").onclick = () => {
  const v = prompt("Retardo de audio de este dispositivo en ms (0 a 400).\nSúbelo si TÚ tocas a tiempo pero la app dice que vas tarde (típico con Bluetooth).", offsetMs);
  if (v !== null && isFinite(v)) { offsetMs = Math.max(-200, Math.min(400, Math.round(+v))); save("bass.offset", offsetMs); }
};
addEventListener("online", sync);
home(); sync().then(pull);
addEventListener("focus", pull);
addEventListener("online", pull);
addEventListener("hashchange", () => { readKey(); pull(); });
