/* Steps the mission every 50 ms and fails if the ship or booster
   bounding box overlaps the airliner, captions, header, nav, labels, or buttons.
   Hit targets drawn on the rocket and the computer are excluded: they sit on
   those drawings on purpose. */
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
  function box(el) {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) return null;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return null;
    return { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
  }
  const svg = document.getElementById("scene");
  const ship = box(svg.getElementById("ship"));
  const boost = box(svg.getElementById("booster"));
  const targets = [];
  function add(name, el) {
    const b = box(el);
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
  return { ship: ship, boost: boost, targets: targets };
})()`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const failures = [];
let steps = 0;
for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__seek && document.documentElement.classList.contains("ready"));
  const film = await page.evaluate(() => {
    const sample = window.__pose(0);
    return sample && typeof sample.t === "number" ? 20.4 : 20.4;
  });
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
  }
  if (errors.length) failures.push(vp.width + "x" + vp.height + " pageerror " + errors[0]);
  await page.close();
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
    console.log(info.n + " " + info.first + " .. " + info.last.replace(/^.*t=/, "t="));
  });
  process.exit(1);
}
console.log("PASS steps=" + steps + " viewports=" + viewports.map((v) => v.width + "x" + v.height).join(",") + " dt=50ms");
