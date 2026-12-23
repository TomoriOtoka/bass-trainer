// Pure logic shared by the student and teacher pages (also runs in Node for tests).
(function (root) {
  const pad = n => String(n).padStart(2, "0");
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (key, n) => {
    const [y, m, d] = key.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  };

  const grade = s => s >= 97 ? "S" : s >= 92 ? "A+" : s >= 85 ? "A" : s >= 70 ? "B" : s >= 55 ? "C" : "D";

  // targets and taps are in seconds. Positive offset = late.
  function scoreRun(targets, taps, beatSec) {
    const window_ = Math.min(0.25, beatSec * 0.45);
    const used = new Set(), offsets = [];
    let points = 0, misses = 0;
    for (const t of targets) {
      let best = -1;
      taps.forEach((x, i) => {
        if (!used.has(i) && Math.abs(x - t) <= window_ && (best < 0 || Math.abs(x - t) < Math.abs(taps[best] - t))) best = i;
      });
      if (best < 0) { misses++; continue; }
      used.add(best);
      const off = taps[best] - t;
      offsets.push(off * 1000);
      points += judge(off).points;
    }
    const extras = taps.length - used.size;
    const score = targets.length ? Math.max(0, Math.round((points - extras * 50) / targets.length)) : 0;
    const mean = offsets.length ? offsets.reduce((a, b) => a + b, 0) / offsets.length : 0;
    const spread = offsets.length ? Math.sqrt(offsets.reduce((a, b) => a + (b - mean) ** 2, 0) / offsets.length) : 0;
    return { score, grade: grade(score), hits: offsets.length, misses, extras,
             meanMs: Math.round(mean), spreadMs: Math.round(spread) };
  }

  function judge(offsetSec) {
    const ms = Math.abs(offsetSec * 1000);
    if (ms <= 50) return { label: "Perfecto", points: 100 };
    const dir = offsetSec < 0 ? "antes" : "después";
    if (ms <= 100) return { label: "Bien, un poco " + dir, points: 75 };
    if (ms <= 160) return { label: "Muy " + dir, points: 40 };
    return { label: "Demasiado " + dir, points: 10 };
  }

  // Tempo for `today`, derived only from earlier days, so changes apply the next day.
  function bpmFor(events, exercise, today, r) {
    const best = {};
    for (const e of events)
      if (e.module === "rhythm" && e.exercise === exercise && e.completed && e.day < today)
        best[e.day] = Math.max(best[e.day] ?? 0, e.score);
    let bpm = r.startBpm;
    for (const day of Object.keys(best).sort()) {
      if (best[day] >= r.levelUpAt) bpm += r.step;
      else if (best[day] < r.easeOffAt) bpm -= r.step;
      bpm = Math.min(r.maxBpm, Math.max(r.minBpm, bpm));
    }
    return bpm;
  }

  // A day counts with at least one finished exercise. Missed days are forgiven
  // up to restPerWeek within any 7-day span; forgiven days don't add to the count.
  function streak(events, today, restPerWeek) {
    const days = [...new Set(events.filter(e => e.completed).map(e => e.day))].sort();
    let count = 0, best = 0, prev = null, rests = [];
    const bridge = upTo => {          // can we get from prev to upTo?
      for (let d = addDays(prev, 1); d < upTo; d = addDays(d, 1)) {
        rests = rests.filter(r => r > addDays(d, -7));
        if (rests.length >= restPerWeek) return false;
        rests.push(d);
      }
      return true;
    };
    for (const day of days) {
      if (day > today) break;
      if (prev && !bridge(day)) { count = 0; rests = []; }
      count++; prev = day; best = Math.max(best, count);
    }
    if (prev && prev < today && !bridge(today)) count = 0;
    return { current: count, best, doneToday: days.includes(today) };
  }

  const api = { dayKey, addDays, grade, scoreRun, judge, bpmFor, streak };
  if (typeof module !== "undefined") module.exports = api; else root.Core = api;
})(typeof window !== "undefined" ? window : globalThis);
