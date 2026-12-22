"use strict";
{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
document.querySelector("header").id = "top";

/* Repos that are public on GitHub. Add a name here once it is pushed and its link appears. */
const user = "yoshdavid136", live = ["Git-Workflow-Basics", "wegottarun", "document-editor", "kubernetes-fundamentals", "docker-website", "aviation-site-template", "clippingbot", "socialfinder"];
const code = r => live.includes(r) ? `<a href="https://github.com/${user}/${r}">See the code on GitHub</a>` : "";
document.querySelectorAll("[data-repo]").forEach(p => { p.innerHTML = code(p.dataset.repo); if (!p.innerHTML) p.hidden = true; });

/* ---- Project list ---- */
const all = [
  ["We Gotta Run!", "Find run clubs, track runs and follow a training plan", "In progress", "wegottarun"],
  ["Document editor", "Desktop text and Markdown editor built on design patterns", "Finished", "document-editor"],
  ["Kubernetes lab", "A web app that replaces its own failed copies", "Finished", "kubernetes-fundamentals"],
  ["Grid pathfinding", "Greedy search, A* and a planner solve the same maze", "Finished", "grid-pathfinding"],
  ["Socialfinder", "Scores social profiles by niche and explains why", "Finished", "socialfinder"],
  ["ClippingBot", "Cuts long streams into highlight reels", "Prototype", "clippingbot"],
  ["LeadHarvest", "Finds businesses with no website and drafts one for them", "Finished", "outreach", 0],
  ["Auto email sender", "Email campaigns with previews, limits and opt-outs", "Finished", "outreach", 1],
  ["BrandReach", "Finds online brands and their public contacts", "Prototype", "outreach", 2],
  ["UGC creator finder", "Searches three platforms for creators in a niche", "Prototype", "outreach", 3],
  ["UGC outbound", "Picks the best contact at each brand and drafts one pitch", "Prototype", "outreach", 4],
  ["Aviation site template", "Eight-page site for a small aviation business", "In progress", "aviation-site-template"],
  ["Docker website", "A web page packaged and versioned as a container", "Finished", "docker-website"],
  ["Git workflow basics", "Branches, reviews and a deliberate merge conflict", "Finished", "git-workflow"]
];
let show = "All";
function drawList() {
  $("filters").innerHTML = ["All", "Finished", "In progress", "Prototype"].map(s => `<button aria-pressed="${s === show}">${s} (${s === "All" ? all.length : all.filter(p => p[2] === s).length})</button>`).join("");
  $("list").innerHTML = all.filter(p => show === "All" || p[2] === show).map(p => `<a href="#${p[3]}"${p[4] != null ? ` data-tool="${p[4]}"` : ""}><b>${p[0]}</b><span>${p[1]}</span><span>${p[2]}</span></a>`).join("");
}
$("filters").onclick = e => { const b = e.target.closest("button"); if (b) { show = b.textContent.replace(/ \(.*/, ""); drawList(); } };
$("list").onclick = e => { const a = e.target.closest("[data-tool]"); if (a) drawTool(+a.dataset.tool); };
drawList();

/* ---- Pathfinding grid ---- */
{
  const W = innerWidth < 600 ? 16 : 26, H = innerWidth < 600 ? 13 : 15, C = 24, svg = $("grid");
  let free, S, G, view = "a", timer, paint = null;
  svg.setAttribute("viewBox", `0 0 ${W * C} ${H * C}`);
  const mid = c => `${c % W * C + C / 2},${Math.floor(c / W) * C + C / 2}`;
  function random(trap) {
    for (let k = 0; k < 5000; k++) {
      free = Array.from({ length: W * H }, () => Math.random() > 0.27);
      S = W * Math.floor(1 + Math.random() * (H - 2)) + 1; G = W * Math.floor(1 + Math.random() * (H - 2)) + W - 2; free[S] = free[G] = true;
      const a = aStar(free, W, H, S, G).path; if (!a) continue;
      if (!trap || greedyBestFirst(free, W, H, S, G).path.length >= a.length + 4) return;
    }
  }
  function draw(anim) {
    clearInterval(timer);
    const a = aStar(free, W, H, S, G), g = greedyBestFirst(free, W, H, S, G), r = view === "a" ? a : g;
    svg.innerHTML = free.map((f, i) => `<rect data-i="${i}" x="${i % W * C}" y="${Math.floor(i / W) * C}" width="${C}" height="${C}"${f ? "" : ' class="wall"'}/>`).join("") + `<g id="lines"></g>` +
      [[S, "S"], [G, "G"]].map(([c, t]) => `<g pointer-events="none"><circle cx="${mid(c).split(",")[0]}" cy="${mid(c).split(",")[1]}" r="11" fill="#fff"/><text x="${mid(c).split(",")[0]}" y="${+mid(c).split(",")[1] + 6}" text-anchor="middle" font-size="16" font-weight="800" fill="#0c1a3d">${t}</text></g>`).join("");
    const cells = svg.querySelectorAll("rect");
    const lines = () => svg.querySelector("#lines").innerHTML = g.path ? `<polyline pointer-events="none" stroke="#ff5a36" stroke-width="8" points="${a.path.map(mid).join(" ")}"/><polyline pointer-events="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="7 7" points="${g.path.map(mid).join(" ")}"/>` : "";
    const say = x => x.path ? `${x.path.length - 1} steps, ${x.order.length} cells checked` : "No route. Remove a wall.";
    $("aOut").textContent = say(a); $("gOut").textContent = say(g);
    if (!anim || calm) { r.order.forEach(c => cells[c].classList.add("seen")); lines(); return; }
    let i = 0; const step = Math.max(1, Math.round(r.order.length / 45));
    timer = setInterval(() => { for (let k = 0; k < step && i < r.order.length; k++) cells[r.order[i++]].classList.add("seen"); if (i >= r.order.length) { clearInterval(timer); lines(); } }, 25);
  }
  const at = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.dataset.i != null && svg.contains(t) ? +t.dataset.i : -1; };
  const set = c => { if (c >= 0 && c !== S && c !== G && free[c] !== paint) { free[c] = paint; draw(); } };
  svg.addEventListener("click", e => { if (e.pointerType === "mouse") return; const c = at(e); if (c >= 0) { paint = !free[c]; set(c); paint = null; } });
  svg.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; const c = at(e); if (c >= 0) { paint = !free[c]; set(c); } });
  svg.addEventListener("pointermove", e => { if (paint !== null && e.pointerType === "mouse") set(at(e)); });
  addEventListener("pointerup", () => paint = null);
  const see = v => { view = v; $("showA").setAttribute("aria-pressed", v === "a"); $("showG").setAttribute("aria-pressed", v === "g"); draw(true); };
  $("newMap").onclick = () => { random(); draw(true); }; $("trap").onclick = $("toTrap").onclick = () => { random(true); draw(true); };
  $("showA").onclick = () => see("a"); $("showG").onclick = () => see("g");
  random(true); draw(true);
}

/* ---- We Gotta Run! ---- */
{
  let tab = "Run", st = "idle", t = 0, dist = 0, pts = [], timer, radius = 10, home = { lat: 35.5, lon: -97.62 };
  const clubs = [["Sunrise Striders", 35.52, -97.6, "Tuesdays, 6 am"], ["Lakeside Loop Club", 35.57, -97.59, "Saturdays, 7 am"], ["Track Night", 35.47, -97.51, "Thursdays, 6 pm"], ["Red Dirt Trail Runners", 35.65, -97.48, "Sundays, 8 am"], ["Southside Social Run", 35.33, -97.49, "Wednesdays, 6 pm"]].map(([name, lat, lon, when]) => ({ name, when, mi: haversineMeters(home, { lat, lon }) / METERS_PER_MILE })).sort((a, b) => a.mi - b.mi);
  const plan = [["Mon", "Rest day", ""], ["Tue", "8 mi, tempo run", "3 mi at tempo effort"], ["Wed", "6 mi, easy run", "Conversational"], ["Thu", "Strength training", "Hips and glutes"], ["Fri", "6 mi, easy run", "Conversational"], ["Sat", "16 mi, long run", "Steady, practice fueling"], ["Sun", "5 mi, recovery run", "Very easy"]];
  const gps = i => { const a = i / 95 * 2 * Math.PI; return { lat: home.lat + 0.0042 * Math.sin(a) + 0.0011 * Math.sin(3 * a), lon: home.lon + 0.0062 * Math.cos(a) + 0.0012 * Math.cos(2 * a) }; };
  function tick() { t += 10; const p = gps(pts.length); if (pts.length) dist += haversineMeters(pts.at(-1), p); pts.push(p); paintRun(); }
  function paintRun() {
    if (tab !== "Run") return;
    const mi = dist / METERS_PER_MILE;
    $("mT").textContent = formatDuration(t); $("mD").textContent = mi.toFixed(2); $("mP").textContent = dist > 20 ? formatPace(t / mi) : "--:--";
    const xy = pts.map(p => `${(160 + (p.lon - home.lon) * 17000).toFixed(1)},${(170 - (p.lat - home.lat) * 21000).toFixed(1)}`);
    $("route").innerHTML = pts.length ? `<polyline points="${xy.join(" ")}" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${xy.at(-1).split(",")[0]}" cy="${xy.at(-1).split(",")[1]}" r="9" fill="#fff" stroke="#0284c7" stroke-width="5"/>` : `<text x="160" y="170" text-anchor="middle" fill="#a9b7cc" font-size="15">Your route appears here</text>`;
  }
  const btn = { idle: [["Start run", "#22c55e", "go"]], running: [["Pause", "#f59e0b", "pause"]], paused: [["Resume", "#22c55e", "resume"], ["Finish", "#f87171", "stop"]] };
  function act(x) {
    clearInterval(timer);
    if (x === "go") { t = 0; dist = 0; pts = []; tick(); }
    st = { go: "running", resume: "running", pause: "paused", stop: "idle" }[x];
    if (st === "running") timer = setInterval(tick, 160);
    render();
  }
  function render() {
    $("tabs").innerHTML = ["Clubs", "Run", "Coach"].map(n => `<button role="tab" aria-selected="${n === tab}">${n}</button>`).join("");
    if (tab === "Run") {
      $("scr").innerHTML = `<div class="mets"><div><b id="mT"></b><span>Duration</span></div><div><b id="mD"></b><span>Miles</span></div><div><b id="mP"></b><span>Pace /mi</span></div></div><div class="ctl">${btn[st].map(b => `<button style="background:${b[1]}" data-x="${b[2]}">${b[0]}</button>`).join("")}</div><svg id="route" viewBox="0 0 320 340"></svg>`;
      paintRun();
    } else if (tab === "Clubs") {
      $("scr").innerHTML = `<div class="pad"><h3>Clubs near you</h3><label>Within <b id="rO"></b> miles<input type="range" id="rad" min="1" max="20" value="${radius}"></label><div id="cl"></div></div>`;
      const f = () => { radius = +$("rad").value; $("rO").textContent = radius; const c = clubs.filter(c => c.mi <= radius); $("cl").innerHTML = c.map(c => `<div class="item"><b>${c.name}</b><span>${c.mi.toFixed(1)} mi away. ${c.when}</span></div>`).join("") || `<p>No run clubs within ${radius} miles yet.</p>`; };
      $("rad").oninput = f; f();
    } else $("scr").innerHTML = `<div class="pad"><h3>Week 3: Build Phase</h3>${plan.map(d => `<div class="item"><b>${d[0]}: ${d[1]}</b><span>${d[2]}</span></div>`).join("")}</div>`;
  }
  $("tabs").onclick = e => { const b = e.target.closest("button"); if (b) { tab = b.textContent; render(); } };
  $("scr").onclick = e => { const b = e.target.closest("[data-x]"); if (b) act(b.dataset.x); };
  for (let i = 0; i < 62; i++) { const p = gps(i); if (i) dist += haversineMeters(pts.at(-1), p); pts.push(p); t += i ? 10 : 0; }
  st = "paused"; render();
}

/* ---- Document editor ---- */
{
  const doc = $("doc"), hl = $("hl"); let mode = "plain", cur = -1, before = null;
  const names = { plain: "Plain text", word: "Whole word", regex: "Regex" };
  const get = () => { try { return findAll(mode, doc.value, $("find").value); } catch { return null; } };
  function draw() {
    $("modes").innerHTML = Object.entries(names).map(([k, v]) => `<button data-m="${k}" aria-pressed="${k === mode}">${v}</button>`).join("");
    const m = get(), v = doc.value; let out = "", i = 0;
    (m || []).forEach(([a, b], n) => { out += esc(v.slice(i, a)) + `<mark${n === cur ? ' class="cur"' : ""}>${esc(v.slice(a, b))}</mark>`; i = b; });
    hl.innerHTML = out + esc(v.slice(i)) + "\n"; hl.scrollTop = doc.scrollTop;
    $("hits").textContent = m ? `${m.length} match${m.length === 1 ? "" : "es"}` : "That regex isn’t valid"; $("next").disabled = $("all").disabled = !m || !m.length;
    $("words").textContent = `${v.split(/\s+/).filter(Boolean).length} words, Markdown`; $("undo").disabled = before === null;
  }
  $("modes").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { mode = b.dataset.m; cur = -1; draw(); } };
  doc.oninput = () => { cur = -1; before = null; draw(); }; $("find").oninput = () => { cur = -1; draw(); }; doc.onscroll = () => hl.scrollTop = doc.scrollTop;
  $("next").onclick = () => { cur = (cur + 1) % get().length; draw(); };
  $("all").onclick = () => { const r = $("repl").value; before = doc.value; doc.value = doc.value.replace(strategies[mode]($("find").value), () => r); cur = -1; draw(); };
  $("undo").onclick = () => { doc.value = before; before = null; draw(); };
  draw();
}

/* ---- Kubernetes lab ---- */
{
  const id = () => Array.from({ length: 5 }, () => "bcdfghjklmnpqrstvwxz2456789"[Math.random() * 27 | 0]).join("");
  let want = 3, rr = 0, pods = [], msgs = ["Hello from MySQL in Kubernetes!", "David was here - deployed with k3d"];
  const set = "7c9d8f6b5";
  function add(ready) { const p = { n: `web-${set}-${id()}`, s: ready ? "Running" : "Starting" }; pods.push(p); if (!ready) setTimeout(() => { if (p.s === "Starting") { p.s = "Running"; draw(); } }, 1600); }
  function kill(p) { if (p.s === "Terminating") return; p.s = "Terminating"; setTimeout(() => { pods = pods.filter(x => x !== p); draw(); }, 1800); }
  function sync() { const up = pods.filter(p => p.s !== "Terminating"); for (let i = up.length; i < want; i++) add(); up.slice(want).forEach(kill); draw(); }
  function draw() {
    $("want").textContent = `${want} web pod${want === 1 ? "" : "s"}`; $("less").disabled = want === 1; $("more").disabled = want === 6;
    $("pods").innerHTML = `<div class="pod db"><b>mysql</b>Running<br>${msgs.length} messages</div>` + pods.map(p => `<div class="pod ${p.s === "Starting" ? "new" : p.s === "Terminating" ? "end" : ""}"><b>${p.n}</b>${p.s}<button data-n="${p.n}"${p.s === "Terminating" ? " disabled" : ""}>Delete</button></div>`).join("");
  }
  function send() { const up = pods.filter(p => p.s === "Running"); $("resp").textContent = up.length ? JSON.stringify({ pod: up[rr++ % up.length].n, messages: msgs.map((message, i) => ({ id: i + 1, message })) }, null, 2) : "No pod is ready yet. Try again in a second."; }
  $("less").onclick = () => { want--; sync(); }; $("more").onclick = () => { want++; sync(); }; $("req").onclick = send;
  $("ins").onclick = () => { msgs.push(msgs.length === 2 ? "Added after deploy - no rebuild needed" : `Message ${msgs.length + 1}`); if (msgs.length > 6) msgs.splice(2, 1); draw(); send(); };
  $("pods").onclick = e => { const b = e.target.closest("[data-n]"); if (b) { kill(pods.find(p => p.n === b.dataset.n)); sync(); } };
  for (let i = 0; i < 3; i++) add(true); draw(); send();
}

/* ---- Socialfinder ---- */
{
  const names = { keyword: "Keywords", followers: "Followers", engagement: "Engagement", contact: "Contact", recency: "Recency" };
  const pre = { "Strong fit": ["Online fitness coach. Fat loss and strength. DM me", 18400, 4.2, "email", 3], "Too small": ["Strength coach in training", 1300, 6, "none", 9], "Meme page": ["The funniest gym meme page. Parody account", 210000, 4.5, "none", 1] };
  function draw() {
    const f = Math.round(10 ** $("pF").value), er = +$("pE").value, d = +$("pD").value;
    $("oF").textContent = Number(f.toPrecision(3)).toLocaleString("en-US"); $("oE").textContent = er.toFixed(1) + "%"; $("oD").textContent = d === 0 ? "today" : `${d} day${d === 1 ? "" : "s"} ago`;
    const r = scoreProfile({ bio: $("pBio").value, followers: f, er: er ? er / 100 : null, days: d, contact: $("pC").value });
    $("pts").textContent = r.score.toFixed(1); $("tier").textContent = `Tier ${r.tier}`;
    $("sigs").innerHTML = Object.entries(r.signals).map(([k, v]) => `<div class="sig"><span>${names[k]}</span><i><u style="width:${v * 100}%"></u></i><span>${Math.round(v * 100)}%</span></div>`).join("");
    $("why").textContent = (r.hits.length ? `Bio matches: ${r.hits.join(", ")}.` : "No niche keywords in the bio.") + (r.neg ? " It also hits an excluded phrase, which costs 20 points." : "") + (f > niche.cap ? " Likely too large to reply, which costs 30 points." : "");
  }
  $("presets").innerHTML = Object.keys(pre).map(k => `<button>${k}</button>`).join("");
  $("presets").onclick = e => { const p = pre[e.target.textContent]; if (p) { $("pBio").value = p[0]; $("pF").value = Math.log10(p[1]); $("pE").value = p[2]; $("pC").value = p[3]; $("pD").value = p[4]; draw(); } };
  ["pBio", "pF", "pE", "pD", "pC"].forEach(i => $(i).oninput = draw); draw();
}

/* ---- ClippingBot ---- */
{
  const rate = [.3, .4, .2, .5, .7, .6, .3, .2, .4, .8, .9, .5, .3, .2, .4, .6, .5, .3, .7, .7, .4, .2, .3, .5, .6, .8, .4, .3, .2];
  const win = rate.map((c, i) => ({ start: i * 10, end: i * 10 + 20, content: c })), peaks = [[27, .7], [48, .9], [104, 1], [163, .95], [231, .6], [262, .85]].map(([s, score]) => ({ start: s, end: s + 2, score }));
  const mm = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`; let loud = true;
  function draw() {
    const svg = $("tl"), W = Math.max(600, svg.parentNode.clientWidth), n = +$("cN").value, x = s => 8 + s / 300 * (W - 16);
    svg.style.width = W + "px"; svg.setAttribute("viewBox", `0 0 ${W} 270`);
    const r = pickClips(win, loud ? peaks : [], n, 8, 16);
    const top = v => 190 - v / 1.4 * 150;
    svg.innerHTML = r.picked.map(p => `<rect x="${x(p.start)}" y="26" width="${x(p.end) - x(p.start)}" height="196" fill="#ff5a36"/>`).join("") +
      r.windows.map(w => { const a = x(w.start + 6), b = x(w.start + 14) - a; return `<rect x="${a}" y="${top(w.combined)}" width="${b}" height="${190 - top(w.combined)}" fill="light-dark(#8fabf7,#5b7de0)"/><rect x="${a}" y="${top(w.content)}" width="${b}" height="${190 - top(w.content)}" fill="light-dark(#1747c9,#c3d2ff)"/>`; }).join("") +
      (loud ? peaks.map(p => `<path d="M${x(p.start + 1)} 200l7 14h-14z" fill="var(--ink)"/>`).join("") : "") +
            [0, 60, 120, 180, 240, 300].map(s => `<text x="${x(s)}" y="250" text-anchor="${s === 0 ? "start" : s === 300 ? "end" : "middle"}">${mm(s)}</text>`).join("");
    $("oN").textContent = n; $("picks").innerHTML = r.picked.map(p => `<span>${mm(p.start)} to ${mm(p.end)}</span>`).join("");
  }
  $("cN").oninput = draw; $("loud").onclick = () => { loud = !loud; $("loud").setAttribute("aria-pressed", loud); draw(); };
  const roClip = new ResizeObserver(draw); roClip.observe($("tl").parentNode); draw();
}

/* ---- Outreach tools ---- */
const tools = [
  ["LeadHarvest", "leadgen", "leadgenerationscraper", "Finished", "Finds local businesses that don’t have a website, builds a simple one for each from its public details, and emails it to the owner once you approve it.", ["Leads appear in the table as they’re found", "20 color themes, chosen by trade", "Nothing is sent until you preview and approve it, unless you turn on auto-send"]],
  ["Auto email sender", "emailer", "autoemailsender", "Finished", "Runs a small email campaign from start to finish: find leads, choose who to contact, edit the message, preview it, send it.", ["Previews by default, so sending is a separate step", "Remembers who was already emailed", "Keeps a do-not-contact list"]],
  ["BrandReach", "ecom", "ecommercescraper", "Prototype", "Finds online brands in a niche and country, then reads each brand’s own site for an email address and social links.", ["Spots Shopify stores", "Filters by the type of contact found", "Exports to a spreadsheet"]],
  ["UGC creator finder", "ugc", "ugcscraper", "Prototype", "Searches TikTok, Instagram and YouTube for creators in several niches at once and lists their public profile details.", ["Live results while it searches", "Filters by platform and niche", "Waits between pages to go easy on sites"]],
  ["UGC outbound", null, "ugcoutbound", "Prototype", "A command-line tool that finds brands, picks the best public inbox at each one, and prepares a single personal pitch.", ["Skips pages a site asks robots not to read", "Caps sends at 25 a day unless you change it", "Adds an address and opt-out line to every email"]]
];
function drawTool(i) {
  const [n, img, repo, state, about, pts] = tools[i];
  $("tools").innerHTML = tools.map((t, k) => `<button role="tab" data-k="${k}" aria-selected="${k === i}">${t[0]}</button>`).join("");
  const ranks = [["creators@, partnerships@, collab@", "Best"], ["marketing@, press@", "Good"], ["hello@, info@, or a person", "Fine"], ["support@, orders@", "Last resort"]];
  $("tool").innerHTML = `<div><h3 style="font-size:28px">${n}</h3><p class="state">${state}</p><p>${about}</p><ul>${pts.map(p => `<li>${p}</li>`).join("")}</ul><p>${code(repo)}</p></div>` +
    (img ? `<figure><img src="img/${img}.webp" width="1200" height="750" alt="${n} dashboard with sample rows"><figcaption>The real dashboard with made-up sample data</figcaption></figure>` : `<div class="cmp"><h3 style="margin-bottom:14px">How it ranks inboxes</h3>${ranks.map(r => `<div style="border-top:0"><b>${r[1]}</b><p>${r[0]}</p></div>`).join("")}</div>`);
}
$("tools").onclick = e => { const b = e.target.closest("[data-k]"); if (b) { drawTool(+b.dataset.k); $("tools").children[b.dataset.k].focus(); } };
drawTool(0);
}
