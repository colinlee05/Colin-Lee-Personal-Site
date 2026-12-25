import { createWorld } from "./world.js";

const drawer = document.getElementById("drawer");
const drawerBody = document.getElementById("drawer-body");
const drawerTitle = document.getElementById("drawer-title");
const drawerKicker = document.getElementById("drawer-kicker");
const portfolio = document.getElementById("portfolio");
const portfolioBody = document.getElementById("portfolio-body");
const promptEl = document.getElementById("prompt");
const promptText = document.getElementById("prompt-text");
const templates = document.getElementById("templates");
const boot = document.getElementById("boot");

const PANELS = {
  about: { kicker: "ABOUT", title: "Colin Lee", panel: "about" },
  lsu: { kicker: "LSU / BATON ROUGE", title: "Education, Honors, AKPsi", panel: "lsu" },
  nola: { kicker: "NEW ORLEANS", title: "Roots, Experience, Timeline", panel: "nola" },
  projects: { kicker: "PROJECTS HANGAR", title: "Projects", panel: "projects" },
  certs: { kicker: "SECURITY VAULT", title: "Certifications", panel: "certs" },
  starbase: { kicker: "STARBASE", title: "Orbital Launch Mount", panel: "starbase" },
  runway: { kicker: "RUNWAY", title: "Baton Rouge Runway", panel: "runway" },
  contact: { kicker: "COMMS", title: "Contact", panel: "contact" },
};

let world = null;
let audioOn = false;
let audioCtx = null;
let turnstileWidget = null;
let currentPanel = null;

function $(id) { return document.getElementById(id); }

function beep(freq, dur) {
  if (!audioOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = freq;
    o.type = "triangle";
    g.gain.value = 0.04;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  } catch (err) { /* audio optional */ }
}

function fillFromPanel(target, name) {
  target.replaceChildren();
  const node = templates.querySelector('[data-panel="' + name + '"]');
  if (!node) return;
  Array.from(node.childNodes).forEach((child) => {
    target.appendChild(child.cloneNode(true));
  });
}

function bindPassword() {
  const passwordInput = $("password-input");
  const strengthBar = $("strength-bar");
  const strengthText = $("strength-text");
  if (!passwordInput || !strengthBar || !strengthText) return;
  passwordInput.addEventListener("input", function () {
    const password = passwordInput.value;
    if (!password.length) {
      strengthBar.style.width = "0%";
      strengthText.textContent = "";
      return;
    }
    let strength = 0;
    if (password.length >= 12) strength = 2;
    else if (password.length >= 8) strength = 1;
    if (strength > 0) {
      if (/[a-z]/.test(password)) strength++;
      if (/[A-Z]/.test(password)) strength++;
      if (/[0-9]/.test(password)) strength++;
      if (/[^a-zA-Z0-9]/.test(password)) strength++;
    }
    const map = {
      0: ["Weak", "#e06b6b", 25],
      1: ["Weak", "#e06b6b", 25],
      2: ["Medium", "#e0a15a", 66],
      3: ["Medium", "#e0a15a", 66],
    };
    const result = strength >= 4 ? ["Strong", "#7dcea0", 100] : (map[strength] || map[0]);
    strengthBar.style.width = result[2] + "%";
    strengthBar.style.backgroundColor = result[1];
    strengthText.textContent = "Strength: " + result[0];
    strengthText.style.color = result[1];
  });
}

function localTurnstileHost() {
  return location.hostname === "localhost" || location.hostname === "127.0.0.1";
}

function ensureTurnstile() {
  const box = $("turnstile-box");
  if (!box) return;
  if (window.turnstile && turnstileWidget != null && turnstileWidget !== "local") {
    try { window.turnstile.remove(turnstileWidget); } catch (err) { /* remount below */ }
  }
  turnstileWidget = null;
  box.replaceChildren();
  if (localTurnstileHost()) {
    const note = document.createElement("p");
    note.className = "turnstile-local";
    note.textContent = "Cloudflare check runs on colinlee.me.";
    box.appendChild(note);
    turnstileWidget = "local";
    return;
  }
  if (!window.turnstile) return;
  turnstileWidget = window.turnstile.render(box, {
    sitekey: "0x4AAAAAAB1PvBKaMsHMUxVJ",
    action: "managed",
    theme: "dark",
  });
}

function bindContact() {
  const contactForm = $("contact-form");
  if (!contactForm || contactForm.dataset.bound) return;
  contactForm.dataset.bound = "1";
  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const submitButton = contactForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    const existingMsg = contactForm.querySelector(".form-message");
    if (existingMsg) existingMsg.remove();
    try {
      const response = await fetch(contactForm.action, { method: "POST", body: formData });
      const message = document.createElement("div");
      message.classList.add("form-message");
      if (response.ok) {
        message.classList.add("success");
        message.textContent = "Message successfully sent! 👍";
        contactForm.reset();
      } else {
        message.classList.add("error");
        message.textContent = "Message not delivered. Please try again. ⚠️";
      }
      contactForm.appendChild(message);
    } catch (error) {
      const message = document.createElement("div");
      message.classList.add("form-message", "error");
      message.textContent = "Message not delivered. Please try again. ⚠️";
      contactForm.appendChild(message);
    } finally {
      submitButton.disabled = false;
      if (window.turnstile && turnstileWidget !== "local" && turnstileWidget != null) {
        window.turnstile.reset(turnstileWidget);
      }
    }
  });
}

function openDrawer(panel, title) {
  const meta = PANELS[panel] || { kicker: "ZONE", title: title || panel, panel };
  currentPanel = panel;
  drawer.hidden = false;
  drawer.classList.add("on");
  document.body.classList.add("drawer-open");
  document.body.classList.remove("portfolio-open");
  portfolio.classList.remove("on");
  portfolio.hidden = true;
  drawerKicker.textContent = meta.kicker;
  drawerTitle.textContent = title || meta.title;
  fillFromPanel(drawerBody, meta.panel);
  if (panel === "projects") bindPassword();
  if (panel === "contact") {
    bindContact();
    ensureTurnstile();
  }
  drawerBody.querySelectorAll("[data-launch]").forEach((btn) => {
    btn.addEventListener("click", () => world && world.startLaunch());
  });
  drawerBody.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => world && world.setMode(btn.dataset.mode, true));
  });
  beep(520, 0.08);
}

function closeDrawer() {
  drawer.classList.remove("on");
  drawer.hidden = true;
  document.body.classList.remove("drawer-open");
  currentPanel = null;
}

function fillPortfolio() {
  portfolioBody.replaceChildren();
  ["about", "lsu", "nola", "projects", "certs", "contact"].forEach((id) => {
    const section = document.createElement("section");
    fillFromPanel(section, id);
    portfolioBody.appendChild(section);
  });
  bindPassword();
  bindContact();
  ensureTurnstile();
}

function setModeButtons(mode) {
  document.body.className = "mode-" + (mode === "launch" ? "car" : mode)
    + (currentPanel ? " drawer-open" : "")
    + (portfolio.classList.contains("on") ? " portfolio-open" : "");
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    if (!btn.closest(".dock")) return;
    btn.setAttribute("aria-pressed", btn.dataset.mode === mode ? "true" : "false");
  });
  $("t-mode").textContent = mode === "launch" ? "LAUNCH" : mode.toUpperCase();
}

function loadFlight() {
  const host = location.hostname;
  if (host !== "colinlee.me" && host !== "www.colinlee.me") return;
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, 3500);
  fetch("/api/flight", { signal: ctrl.signal })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      if (!data || !data.callsign || data.alt_ft == null) return;
      world && world.setFlight(data);
      $("t-flight").textContent = String(data.callsign) + " · " + Number(data.alt_ft).toLocaleString("en-US") + " FT";
    })
    .catch(function () { /* offline is fine */ })
    .then(function () { clearTimeout(timer); });
}

function bindHud() {
  document.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const id = el.dataset.jump;
      const zone = id === "about" ? "lsu" : id === "certs" ? "certs" : id;
      world.autopilot(zone);
      if (id === "about") {
        setTimeout(() => openDrawer("about", "Colin Lee"), 1100);
      }
    });
  });
  document.querySelectorAll(".dock [data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      if (mode === "starship") world.startLaunch();
      else world.setMode(mode, true);
    });
  });
  document.querySelectorAll("[data-space]").forEach((btn) => {
    btn.addEventListener("click", () => world.spaceJump(btn.dataset.space));
  });
  $("btn-reset-letters").addEventListener("click", () => world.resetLetters());
  $("btn-launch").addEventListener("click", () => world.startLaunch());
  $("btn-portfolio").addEventListener("click", () => {
    fillPortfolio();
    closeDrawer();
    portfolio.hidden = false;
    portfolio.classList.add("on");
    document.body.classList.add("portfolio-open");
  });
  $("portfolio-close").addEventListener("click", () => {
    portfolio.classList.remove("on");
    portfolio.hidden = true;
    document.body.classList.remove("portfolio-open");
  });
  $("drawer-close").addEventListener("click", closeDrawer);
  $("prompt-go").addEventListener("click", () => {
    const p = world.getPrompt();
    if (!p) return;
    if (p.panel === "starbase") world.startLaunch();
    else if (p.panel === "runway") world.setMode("airplane", true);
    else openDrawer(p.panel, p.title);
  });
  $("btn-audio").addEventListener("click", () => {
    audioOn = !audioOn;
    $("btn-audio").textContent = audioOn ? "AUDIO ON" : "AUDIO OFF";
    $("btn-audio").setAttribute("aria-pressed", audioOn ? "true" : "false");
    beep(440, 0.08);
  });
  $("btn-action").addEventListener("click", () => $("prompt-go").click());
  $("btn-boost").addEventListener("pointerdown", () => world.setBoost(true));
  $("btn-boost").addEventListener("pointerup", () => world.setBoost(false));
  $("btn-boost").addEventListener("pointerleave", () => world.setBoost(false));

  const joy = $("joy");
  const knob = $("knob");
  function setKnob(dx, dy) {
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  }
  function handleJoy(e) {
    const r = joy.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const nx = Math.max(-1, Math.min(1, x));
    const ny = Math.max(-1, Math.min(1, y));
    world.setJoy(nx, -ny);
    setKnob(nx * 28, ny * 28);
  }
  joy.addEventListener("pointerdown", (e) => {
    joy.setPointerCapture(e.pointerId);
    handleJoy(e);
  });
  joy.addEventListener("pointermove", (e) => {
    if (e.buttons) handleJoy(e);
  });
  joy.addEventListener("pointerup", () => {
    world.setJoy(0, 0);
    setKnob(0, 0);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      portfolio.classList.remove("on");
      portfolio.hidden = true;
      document.body.classList.remove("portfolio-open");
    }
  });
}

function bootWorld() {
  const canvas = $("view");
  world = createWorld(canvas, {
    onMode: setModeButtons,
    onPrompt(zone) {
      if (!zone) {
        promptEl.classList.remove("on");
        return;
      }
      promptEl.classList.add("on");
      promptText.textContent = "[E / ENTER / TAP] " + zone.title;
    },
    onOpen(panel, title) { openDrawer(panel, title); },
    onAction() {
      const p = world.getPrompt();
      if (!p) return;
      if (p.panel === "starbase") world.startLaunch();
      else if (p.panel === "runway") world.setMode("airplane", true);
      else openDrawer(p.panel, p.title);
    },
    onSmash() { beep(180, 0.12); },
    onFrame(t) {
      $("t-spd").textContent = Math.round(t.speed * 3.2);
      $("t-alt").textContent = Math.round(t.alt).toLocaleString("en-US") + " FT";
    },
  });
  bindHud();
  loadFlight();
  boot.classList.add("gone");

  window.ColinWorld = {
    smashLetters: () => world.smashLetters(),
    resetLetters: () => world.resetLetters(),
    setMode: (m) => (m === "starship" ? world.setMode("starship", true) : world.setMode(m, true)),
    launch: () => world.startLaunch(),
    spaceJump: (d) => world.spaceJump(d),
    open: (panel) => openDrawer(panel, (PANELS[panel] || {}).title),
    autopilot: (id) => world.autopilot(id),
    stats: () => world.canvasStats(),
    state: () => world.state,
  };
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootWorld);
else bootWorld();
