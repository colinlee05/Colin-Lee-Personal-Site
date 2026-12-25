(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FLIGHT_MAX_MS = 30 * 60 * 1000;
  const MAP = { minLon: -125.0, maxLon: -66.5, minLat: 24.2, maxLat: 49.6, w: 920, h: 560 };
  const PARTS = {
    ship: "Ship — the upper stage. Stainless structure, payload bay, and the heat-shield belly that takes reentry.",
    fwd: "Forward flaps — the small canards near the nose. They steer the ship through the belly-flop and the flip.",
    aft: "Aft flaps — the larger rear surfaces. They hold attitude while the ship falls sideways through the atmosphere.",
    booster: "Booster — Super Heavy. It lifts the stack, then flies itself home after hot staging.",
    raptor: "Raptor ring — the engine cluster at the base of the booster. Sea-level Raptors in a tight circular pack.",
    hotstage: "Hot-stage ring — the vented interstage. The ship lights while still attached, then pulls away through the ring."
  };

  function $(id) {
    return document.getElementById(id);
  }

  /* ---------- clocks ---------- */
  function formatCT(date) {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(date);
  }

  function tickClocks() {
    const now = new Date();
    const stamp = formatCT(now);
    const iso = now.toISOString();
    ["clock-header-time", "clock-footer-time"].forEach(function (id) {
      const el = $(id);
      if (!el) return;
      el.textContent = stamp;
      el.dateTime = iso;
    });
  }

  tickClocks();
  window.setInterval(tickClocks, 1000);

  /* ---------- filmstrip ---------- */
  const track = $("film-track");
  const prevBtn = $("film-prev");
  const nextBtn = $("film-next");

  function cardStep() {
    const card = track && track.querySelector(".film-card");
    if (!card) return 320;
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap) || 20;
    return card.getBoundingClientRect().width + gap;
  }

  function scrollFilm(dir) {
    if (!track) return;
    track.scrollBy({ left: dir * cardStep(), behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { scrollFilm(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { scrollFilm(1); });

  if (track) {
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;

    track.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
      track.setPointerCapture(event.pointerId);
    });

    track.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startScroll - dx;
    });

    function endDrag(event) {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
      try { track.releasePointerCapture(event.pointerId); } catch (err) { /* already released */ }
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    track.addEventListener("click", function (event) {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
        moved = false;
      }
    }, true);

    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollFilm(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollFilm(-1);
      }
    });
  }

  /* ---------- flight deck tabs ---------- */
  const tabs = Array.prototype.slice.call(document.querySelectorAll(".deck-tab"));
  const panels = Array.prototype.slice.call(document.querySelectorAll(".deck-panel"));

  function activateTab(next) {
    tabs.forEach(function (tab) {
      const on = tab === next;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (panel) {
      const on = panel.id === next.getAttribute("aria-controls");
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
    if (next.id === "tab-starlink") startStarlink();
    else stopStarlink();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { activateTab(tab); });
    tab.addEventListener("keydown", function (event) {
      let target = null;
      if (event.key === "ArrowRight") target = tabs[(index + 1) % tabs.length];
      if (event.key === "ArrowLeft") target = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === "Home") target = tabs[0];
      if (event.key === "End") target = tabs[tabs.length - 1];
      if (!target) return;
      event.preventDefault();
      activateTab(target);
      target.focus();
    });
  });

  /* ---------- live flight ---------- */
  function project(lat, lon) {
    const x = ((lon - MAP.minLon) / (MAP.maxLon - MAP.minLon)) * MAP.w;
    const y = ((MAP.maxLat - lat) / (MAP.maxLat - MAP.minLat)) * MAP.h;
    return { x: x, y: y };
  }

  function formatAge(ts) {
    const age = Date.now() - Number(ts);
    if (!isFinite(age) || age < 0) return "just now";
    if (age < 60 * 1000) return Math.max(1, Math.round(age / 1000)) + "s ago";
    if (age < 60 * 60 * 1000) return Math.round(age / 60000) + " min ago";
    return Math.round(age / 3600000) + " hr ago";
  }

  function setFlightOffline(reason) {
    const craft = $("map-craft");
    if (craft) craft.hidden = true;
    if ($("flight-callsign")) $("flight-callsign").textContent = "No matching flight right now";
    if ($("flight-alt")) $("flight-alt").textContent = "—";
    if ($("flight-pos")) $("flight-pos").textContent = "—";
    if ($("flight-age")) $("flight-age").textContent = "—";
    if ($("flight-note")) {
      $("flight-note").textContent = reason || "Watching Starlink-committed airlines at or above 25,000 ft within 250 nm of Houston, Chicago, or Seattle.";
    }
  }

  function showFlight(data) {
    const lat = Number(data.lat);
    const lon = Number(data.lon);
    const alt = Number(data.alt_ft);
    const ts = Number(data.ts);
    if (!data.callsign || !isFinite(lat) || !isFinite(lon) || !isFinite(alt)) {
      setFlightOffline();
      return;
    }
    const craft = $("map-craft");
    if (craft) {
      const pt = project(lat, lon);
      craft.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
      craft.hidden = false;
    }
    $("flight-callsign").textContent = String(data.callsign);
    $("flight-alt").textContent = Math.round(alt).toLocaleString("en-US") + " ft";
    $("flight-pos").textContent = lat.toFixed(2) + "°, " + lon.toFixed(2) + "°";
    $("flight-age").textContent = isFinite(ts) ? formatAge(ts) : "—";
    const stale = isFinite(ts) && Date.now() - ts > FLIGHT_MAX_MS;
    $("flight-note").textContent = stale
      ? "Last matching observation is older than 30 minutes. Age is shown from the recorded timestamp."
      : "Live ADS-B · Starlink-equipped airliner. Position is the latest matching cruise flight, not a claim about one airframe’s antenna.";
  }

  function readFlightPayload(data) {
    if (!data || !data.callsign) {
      setFlightOffline();
      return;
    }
    showFlight(data);
  }

  function fetchJson(url) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(function () { ctrl.abort(); }, 4500);
    return fetch(url, { signal: ctrl.signal, cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("offline");
        return res.json();
      })
      .finally(function () { window.clearTimeout(timer); });
  }

  function flightHost() {
    return location.hostname === "colinlee.me" || location.hostname === "www.colinlee.me";
  }

  function loadFlight() {
    const primary = flightHost()
      ? "/api/flight"
      : "https://raw.githubusercontent.com/colinlee05/Colin-Lee-Personal-Site/flight-data/flight.json";
    fetchJson(primary)
      .then(readFlightPayload)
      .catch(function () {
        if (!flightHost()) {
          setFlightOffline();
          return;
        }
        return fetchJson("https://raw.githubusercontent.com/colinlee05/Colin-Lee-Personal-Site/flight-data/flight.json")
          .then(readFlightPayload)
          .catch(function () { setFlightOffline(); });
      });
  }

  setFlightOffline();
  loadFlight();
  window.setInterval(loadFlight, 120000);

  /* ---------- starship callouts ---------- */
  const readout = $("starship-readout");

  function setPart(part) {
    document.querySelectorAll(".bp-part").forEach(function (node) {
      node.classList.toggle("is-hot", node.getAttribute("data-part") === part);
    });
    if (readout && PARTS[part]) readout.textContent = PARTS[part];
  }

  document.querySelectorAll("[data-part]").forEach(function (node) {
    node.addEventListener("mouseenter", function () { setPart(node.getAttribute("data-part")); });
    node.addEventListener("focus", function () { setPart(node.getAttribute("data-part")); });
    node.addEventListener("click", function () { setPart(node.getAttribute("data-part")); });
  });

  /* ---------- starlink canvas ---------- */
  const canvas = $("starlink-canvas");
  let starlinkRaf = 0;
  let starlinkRunning = false;

  function drawStarlink(time) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#f5f3ee";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.54;
    const earthR = Math.min(w, h) * 0.22;

    ctx.strokeStyle = "#d9d5cc";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, earthR + i * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#efece4";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, earthR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#d9d5cc";
    ctx.beginPath();
    ctx.ellipse(cx, cy, earthR, earthR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - earthR);
    ctx.lineTo(cx, cy + earthR);
    ctx.stroke();

    const planes = [
      { tilt: -0.55, rx: earthR + 46, ry: earthR * 0.42, speed: 0.00022, count: 7, phase: 0.2 },
      { tilt: 0.18, rx: earthR + 78, ry: earthR * 0.5, speed: 0.00017, count: 8, phase: 1.1 },
      { tilt: 0.72, rx: earthR + 108, ry: earthR * 0.46, speed: 0.00014, count: 6, phase: 2.0 }
    ];

    planes.forEach(function (plane) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(plane.tilt);
      ctx.strokeStyle = "#5c5a55";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, plane.rx, plane.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < plane.count; i++) {
        const a = plane.phase + (time * plane.speed) + (i / plane.count) * Math.PI * 2;
        const x = Math.cos(a) * plane.rx;
        const y = Math.sin(a) * plane.ry;
        ctx.fillStyle = i === 0 ? "#e4432b" : "#111111";
        ctx.beginPath();
        ctx.arc(x, y, i === 0 ? 3.4 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    ctx.fillStyle = "#5c5a55";
    ctx.font = "12px 'IBM Plex Mono', monospace";
    ctx.fillText("ILLUSTRATIVE LEO GEOMETRY", 24, 32);
  }

  function starlinkLoop(now) {
    if (!starlinkRunning) return;
    drawStarlink(now);
    starlinkRaf = window.requestAnimationFrame(starlinkLoop);
  }

  function startStarlink() {
    if (!canvas) return;
    drawStarlink(0);
    if (reduceMotion || starlinkRunning) return;
    starlinkRunning = true;
    starlinkRaf = window.requestAnimationFrame(starlinkLoop);
  }

  function stopStarlink() {
    starlinkRunning = false;
    if (starlinkRaf) window.cancelAnimationFrame(starlinkRaf);
    starlinkRaf = 0;
  }

  /* ---------- contact form ---------- */
  const contactForm = document.querySelector("#contact form");
  const formStatus = $("form-status");
  let turnstileWidget = null;
  let formStatusTimer = 0;

  function showFormMessage(text, type) {
    if (!formStatus) return;
    formStatus.hidden = false;
    formStatus.className = "form-message " + type;
    formStatus.textContent = text;
    window.clearTimeout(formStatusTimer);
    formStatusTimer = window.setTimeout(function () {
      formStatus.hidden = true;
      formStatus.textContent = "";
    }, 6000);
  }

  function localTurnstileHost() {
    return location.hostname === "localhost" || location.hostname === "127.0.0.1";
  }

  function ensureTurnstile() {
    if (turnstileWidget != null) return;
    const box = $("turnstile-box");
    if (!box) return;
    if (localTurnstileHost()) {
      box.replaceChildren();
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
      theme: "light"
    });
  }

  if (contactForm) {
    contactForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const email = contactForm.querySelector("#email");
      const message = contactForm.querySelector("#message");
      if (!email.value.trim() || !message.value.trim()) {
        showFormMessage("Please add your email and a message.", "error");
        return;
      }

      const formData = new FormData(contactForm);
      const submitButton = contactForm.querySelector('button[type="submit"]');
      submitButton.disabled = true;

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          body: formData
        });

        if (response.ok) {
          try {
            const data = await response.json();
            if (data.success) {
              showFormMessage("Message sent.", "success");
              contactForm.reset();
            } else {
              showFormMessage("Message not delivered. Please try again.", "error");
            }
          } catch (jsonError) {
            showFormMessage("Message sent.", "success");
            contactForm.reset();
          }
        } else {
          showFormMessage("Message not delivered. Please try again.", "error");
        }
      } catch (error) {
        showFormMessage("Message not delivered. Please try again.", "error");
      } finally {
        submitButton.disabled = false;
        if (window.turnstile && turnstileWidget !== "local") {
          if (turnstileWidget != null) window.turnstile.reset(turnstileWidget);
          else window.turnstile.reset();
        }
      }
    });
  }

  let turnstileTries = 0;
  const turnstileTimer = window.setInterval(function () {
    turnstileTries++;
    if (window.turnstile || localTurnstileHost() || turnstileTries > 40) {
      window.clearInterval(turnstileTimer);
      ensureTurnstile();
    }
  }, 250);
})();
