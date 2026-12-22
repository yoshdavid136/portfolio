// Browser ports of the algorithms in the project repos. No page code in here,
// so each function can be checked against the original Python.
"use strict";

/* ---- Grid pathfinding (grid-pathfinding/solve.py) ---- */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  less(i, j) { const x = this.a[i], y = this.a[j]; return x.f !== y.f ? x.f < y.f : x.n < y.n; }
  swap(i, j) { [this.a[i], this.a[j]] = [this.a[j], this.a[i]]; }
  push(v) { let i = this.a.push(v) - 1; while (i && this.less(i, (i - 1) >> 1)) { this.swap(i, (i - 1) >> 1); i = (i - 1) >> 1; } }
  pop() {
    const top = this.a[0], last = this.a.pop();
    if (this.a.length) {
      this.a[0] = last;
      for (let i = 0; ;) {
        let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < this.a.length && this.less(l, m)) m = l;
        if (r < this.a.length && this.less(r, m)) m = r;
        if (m === i) break;
        this.swap(i, m); i = m;
      }
    }
    return top;
  }
}
const manhattan = (a, b, w) => Math.abs(a % w - b % w) + Math.abs(Math.floor(a / w) - Math.floor(b / w));
// free[y * w + x] is true when the cell is open. Same neighbour order as the Python.
function neighbors(c, free, w, h) {
  const x = c % w, y = Math.floor(c / w), out = [];
  if (x + 1 < w && free[c + 1]) out.push(c + 1);
  if (x > 0 && free[c - 1]) out.push(c - 1);
  if (y + 1 < h && free[c + w]) out.push(c + w);
  if (y > 0 && free[c - w]) out.push(c - w);
  return out;
}
function rebuild(from, cur) { const p = [cur]; while (from.has(cur)) { cur = from.get(cur); p.push(cur); } return p.reverse(); }
function greedyBestFirst(free, w, h, start, goal) {
  let n = 0; const q = new Heap(), from = new Map(), seen = new Set([start]), order = [];
  q.push({ f: manhattan(start, goal, w), n, c: start });
  while (q.size) {
    const cur = q.pop().c; order.push(cur);
    if (cur === goal) return { path: rebuild(from, cur), order };
    for (const x of neighbors(cur, free, w, h)) if (!seen.has(x)) {
      seen.add(x); from.set(x, cur); q.push({ f: manhattan(x, goal, w), n: ++n, c: x });
    }
  }
  return { path: null, order };
}
function aStar(free, w, h, start, goal) {
  let n = 0; const q = new Heap(), from = new Map(), g = new Map([[start, 0]]), closed = new Set(), order = [];
  q.push({ f: manhattan(start, goal, w), n, c: start });
  while (q.size) {
    const cur = q.pop().c;
    if (closed.has(cur)) continue;
    closed.add(cur); order.push(cur);
    if (cur === goal) return { path: rebuild(from, cur), order };
    for (const x of neighbors(cur, free, w, h)) {
      const t = g.get(cur) + 1;
      if (t < (g.has(x) ? g.get(x) : Infinity)) { g.set(x, t); from.set(x, cur); q.push({ f: t + manhattan(x, goal, w), n: ++n, c: x }); }
    }
  }
  return { path: null, order };
}

/* ---- We Gotta Run! (useLocationTracker.js, formatters.js, clubs.py) ---- */
const METERS_PER_MILE = 1609.34;
function haversineMeters(a, b) {
  const r = d => d * Math.PI / 180, dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function formatDuration(s) {
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), p = n => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`;
}
function formatPace(secPerMile) {
  if (!Number.isFinite(secPerMile)) return "--:--";
  const t = Math.round(secPerMile);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/* ---- Document editor search strategies (document-editor/editor.py) ---- */
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const strategies = {
  plain: q => new RegExp(escapeRe(q), "gi"),
  word: q => new RegExp("\\b" + escapeRe(q) + "\\b", "gi"),
  regex: q => new RegExp(q, "gm")
};
function findAll(mode, text, q) {
  if (!q) return [];
  return [...text.matchAll(strategies[mode](q))].filter(m => m[0].length).map(m => [m.index, m.index + m[0].length]);
}

/* ---- socialfinder score (socialfinder/scoring.py, niches/fitness_coaches.yaml) ---- */
const niche = {
  keywords: ["coach", "coaching", "trainer", "personal trainer", "nutrition", "fat loss", "strength", "transformation", "dm me", "link in bio", "apply now"],
  negative: ["meme", "fan page", "parody", "not accepting clients"],
  target: 3, min: 2000, max: 80000, soft: 0.5, cap: 1500000, good: 0.04, erUnknown: 0.3,
  fresh: 7, stale: 45, recUnknown: 0.35, linkOnly: 0.55, privatePen: 0.25, bigPen: 0.3, negPen: 0.2,
  weights: { keyword: 0.32, followers: 0.24, engagement: 0.18, contact: 0.14, recency: 0.12 }
};
const clamp01 = x => Math.max(0, Math.min(1, x));
function scoreProfile(p, c = niche) {
  const text = p.bio.toLowerCase(), hits = c.keywords.filter(k => text.includes(k)), neg = c.negative.some(k => text.includes(k));
  const f = p.followers, lo = c.min, hi = c.max;
  const floor = lo * (1 - c.soft), ceil = hi * (1 + 2 * c.soft);
  const s = {
    keyword: clamp01(hits.length / c.target),
    followers: f >= lo && f <= hi ? 1 : f < lo ? clamp01((f - floor) / Math.max(1, lo - floor)) : clamp01((ceil - f) / Math.max(1, ceil - hi)),
    engagement: p.er == null ? c.erUnknown : clamp01(p.er / c.good),
    contact: p.contact === "email" ? 1 : p.contact === "link" ? c.linkOnly : 0,
    recency: p.days == null ? c.recUnknown : clamp01((c.stale - p.days) / (c.stale - c.fresh))
  };
  const sum = Object.values(c.weights).reduce((a, b) => a + b, 0);
  const base = Object.keys(s).reduce((a, k) => a + s[k] * c.weights[k], 0) / sum;
  const penalty = (p.private ? c.privatePen : 0) + (neg ? c.negPen : 0) + (f > c.cap ? c.bigPen : 0);
  const score = Math.round(clamp01(base - penalty) * 1000) / 10;
  return { signals: s, hits, neg, penalty, score, tier: score >= 75 ? "A" : score >= 55 ? "B" : score >= 35 ? "C" : "D" };
}

/* ---- ClippingBot clip picking (clippingbot/detect_highlights.py, merge_signals) ---- */
function pickClips(windows, peaks, count, minLen, maxLen) {
  const w = windows.map((x, id) => {
    let boost = 0;
    for (const p of peaks) if (Math.min(x.end, p.end) - Math.max(x.start, p.start) > 0) boost = Math.max(boost, p.score * 0.4);
    return { ...x, id, combined: x.content + boost };
  });
  const picked = [], used = [];
  for (const c of [...w].sort((a, b) => b.combined - a.combined)) {
    if (picked.length >= count) break;
    if (used.some(r => !(c.end <= r[0] || c.start >= r[1]))) continue;
    const len = Math.max(minLen, Math.min(maxLen, c.end - c.start)), mid = (c.start + c.end) / 2;
    const start = Math.max(0, mid - len / 2);
    picked.push({ ...c, start, end: start + len }); used.push([start, start + len]);
  }
  return { windows: w, picked: picked.sort((a, b) => a.start - b.start) };
}
if (typeof module !== "undefined") module.exports = { greedyBestFirst, aStar, haversineMeters, findAll, scoreProfile, pickClips, formatPace, formatDuration };
