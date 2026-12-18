/* Steps the mission every 50 ms and fails if a vehicle, the airliner, or a
   caption overlaps the header, nav, or another drawing. Also checks the rested
   plate and that leader lines and downlink paths do not cross a drawing. */
import { chromium } from "playwright";

const url = process.env.SITE || "http://127.0.0.1:8765/";
const viewports = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 }
];

function overlapArea(a, b) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (w <= 0.5 || h <= 0.5) return 0;
  return w * h;
}

const probe = `(() => {
  function shown(el) {
    if (!el) return null;
    if (el.hidden) return null;
    let node = el;
    while (node && node !== document.body) {
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") return null;
      if (parseFloat(style.opacity) < 0.12) return null;
      node = node.parentElement;
    }
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return null;
    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  }
  const svg = document.getElementById("scene");
  const ship = shown(svg.getElementById("ship"));
  const boost = shown(svg.getElementById("booster"));
  const targets = [];
  function add(name, el) {
    const b = shown(el);
    if (b) targets.push({ name: name, box: b });
  }
  add("jet", svg.getElementById("jet"));
  add("flight-note", document.getElementById("flight-note"));
  add("mission-caption", document.getElementById("mission-caption"));
  add("header", document.querySelector(".top"));
  add("nav", document.querySelector(".callouts"));
  document.querySelectorAll(".callouts button, .callouts a, .top button, .whisper a, #skip-mission").forEach(function (el, i) {
    add((el.id || el.textContent || "control").trim().slice(0, 24) + "#" + i, el);
  });
  const named = {};
  ["jet", "flight-note", "mission-caption", "header", "nav"].forEach(function (name) {
    const el = name === "header" ? document.querySelector(".top")
      : name === "nav" ? document.querySelector(".callouts")
      : name === "jet" ? svg.getElementById("jet")
      : document.getElementById(name);
    named[name] = shown(el);
  });
  const mobile = document.documentElement.classList.contains("mobile");
  let navClear = true;
  if (mobile && named.nav) {
    ["house", "stadium", "memorial", "tower", "olm", "computer", "ship", "booster"].forEach(function (id) {
      const b = shown(svg.getElementById(id));
      if (b && named.nav.top < b.bottom - 1) navClear = false;
    });
  }
  return { ship: ship, boost: boost, targets: targets, named: named, navClear: navClear, mobile: mobile };
})()`;

const pathsProbe = `(() => {
  const svg = document.getElementById("scene");
  const obstacles = ["tower", "memorial", "stadium", "house", "olm", "ship", "booster", "computer", "jet", "badges"];
  const roots = obstacles.map(function (id) { return svg.getElementById(id); }).filter(Boolean);
  const shapes = [];
  roots.forEach(function (root) {
    root.querySelectorAll("path, rect, circle, ellipse, line, polygon, polyline").forEach(function (shape) {
      shapes.push({ id: root.id, shape: shape });
    });
  });
  function hitAt(x, y) {
    const pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const ctm = svg.getScreenCTM();
    if (!ctm) return "";
    const screen = pt.matrixTransform(ctm);
    const offsets = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]];
    for (let o = 0; o < offsets.length; o++) {
      const local = svg.createSVGPoint();
      local.x = screen.x + offsets[o][0];
      local.y = screen.y + offsets[o][1];
      for (let i = 0; i < shapes.length; i++) {
        const shape = shapes[i].shape;
        const sctm = shape.getScreenCTM();
        if (!sctm) continue;
        let p;
        try { p = local.matrixTransform(sctm.inverse()); } catch (e) { continue; }
        let hit = false;
        try { hit = shape.isPointInStroke(p) || shape.isPointInFill(p); } catch (e2) { hit = false; }
        if (hit) return shapes[i].id;
      }
    }
    return "";
  }
  function walk(node, skipStart, skipEnd) {
    if (!node || !node.getTotalLength) return [];
    const len = node.getTotalLength();
    const hits = [];
    const step = 3;
    for (let d = skipStart; d <= len - skipEnd; d += step) {
      const p = node.getPointAtLength(Math.min(d, len));
      const id = hitAt(p.x, p.y);
      if (id) hits.push(id);
    }
    return hits;
  }
  const own = {
    about: { house: 1 },
    contact: { house: 1, dish: 1 },
    education: { stadium: 1 },
    certifications: { memorial: 1 },
    "blog-updates": { ship: 1 },
    experience: { computer: 1 },
    resume: { computer: 1 },
    projects: { computer: 1 },
    skills: { computer: 1 },
    resources: { computer: 1 }
  };
  const mode = window.__pathMode || "leaders";
  const found = [];
  if (mode === "leaders") {
    const leaderGroup = svg.getElementById("leaders");
    if (leaderGroup) {
      leaderGroup.querySelectorAll("path").forEach(function (node) {
        const id = node.getAttribute("data-for") || "?";
        const allow = own[id] || {};
        const hits = walk(node, 8, 4).filter(function (name) { return !allow[name]; });
        if (hits.length) found.push("leader " + id + " x " + hits[0]);
      });
    }
  }
  if (mode === "links") {
    const home = svg.getElementById("link-home");
    const jet = svg.getElementById("link-jet");
    const homeHits = walk(home, 6, 22).filter(function (id) { return id !== "house"; });
    const jetHits = walk(jet, 6, 16).filter(function (id) { return id !== "jet"; });
    if (homeHits.length) found.push("downlink-home x " + homeHits[0]);
    if (jetHits.length) found.push("downlink-jet x " + jetHits[0]);
  }
  return found;
})()`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const failures = [];
let steps = 0;
const checked = [];
for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
  await page.waitForFunction(() => window.__seek && document.documentElement.classList.contains("ready"));
  const film = 20.4;
  for (let t = 0; t <= film + 0.001; t += 0.05) {
    const sec = Math.round(t * 1000) / 1000;
    await page.evaluate((time) => window.__seek(time), sec);
    const hit = await page.evaluate(probe);
    steps += 1;
    ["ship", "boost"].forEach((name) => {
      const body = hit[name];
      if (!body) return;
      hit.targets.forEach((target) => {
        const area = overlapArea(body, target.box);
        if (area > 0) {
          failures.push(vp.width + "x" + vp.height + " t=" + sec.toFixed(2) + " " + name + " x " + target.name + " area=" + area.toFixed(1));
        }
      });
    });
    const pairs = [
      ["jet", "header"],
      ["flight-note", "header"],
      ["mission-caption", "header"],
      ["mission-caption", "nav"],
      ["flight-note", "nav"]
    ];
    pairs.forEach(([a, b]) => {
      if (!hit.named[a] || !hit.named[b]) return;
      const area = overlapArea(hit.named[a], hit.named[b]);
      if (area > 0) failures.push(vp.width + "x" + vp.height + " t=" + sec.toFixed(2) + " " + a + " x " + b + " area=" + area.toFixed(1));
    });
    if (hit.mobile && hit.named.nav && !hit.navClear) {
      failures.push(vp.width + "x" + vp.height + " t=" + sec.toFixed(2) + " nav x drawing");
    }
  }
  await page.evaluate(() => { window.__pathMode = "leaders"; window.__seek(0); });
  const leaderHits = await page.evaluate(pathsProbe);
  leaderHits.forEach((line) => failures.push(vp.width + "x" + vp.height + " " + line));
  await page.evaluate(() => { window.__pathMode = "links"; window.__seek(10.2); });
  const lineHits = await page.evaluate(pathsProbe);
  lineHits.forEach((line) => failures.push(vp.width + "x" + vp.height + " " + line));
  if (errors.length) failures.push(vp.width + "x" + vp.height + " pageerror " + errors[0]);
  await page.close();
  checked.push(vp.width + "x" + vp.height);
  process.stdout.write("checked " + vp.width + "x" + vp.height + "\n");
}
await browser.close();
if (failures.length) {
  const groups = new Map();
  failures.forEach((line) => {
    const key = line.replace(/t=[0-9.]+ /, "");
    const prev = groups.get(key) || { n: 0, first: line, last: line };
    prev.n += 1;
    prev.last = line;
    groups.set(key, prev);
  });
  console.log("FAIL events=" + failures.length + " kinds=" + groups.size);
  groups.forEach((info) => {
    console.log(info.n + " " + info.first + (info.n > 1 ? " .. " + info.last.replace(/^.*t=/, "t=") : ""));
  });
  process.exit(1);
}
console.log("PASS steps=" + steps + " viewports=" + checked.join(",") + " dt=50ms rest=yes caption=yes leaders=yes downlink=yes");
