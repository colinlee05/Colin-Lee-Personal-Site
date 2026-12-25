(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clockEl = document.getElementById("ct-clock");
  const railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-list a"));
  const sections = ["intro", "work", "flight", "record", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function tickClock() {
    if (!clockEl) return;
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(new Date());
    const map = {};
    parts.forEach(function (part) { map[part.type] = part.value; });
    clockEl.textContent = pad(map.hour) + ":" + pad(map.minute) + ":" + pad(map.second);
  }

  tickClock();
  window.setInterval(tickClock, 1000);

  function markSection(id) {
    railLinks.forEach(function (link) {
      const on = link.getAttribute("data-section") === id;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(function (entries) {
      const visible = entries
        .filter(function (entry) { return entry.isIntersecting; })
        .sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; })[0];
      if (visible && visible.target.id) markSection(visible.target.id);
    }, { rootMargin: "-30% 0px -55% 0px", threshold: [0.1, 0.25, 0.5] });
    sections.forEach(function (section) { observer.observe(section); });
  }

  const projects = [
    {
      url: "vexel.wtf",
      href: "https://vexel.wtf",
      note: "Neighborhood websites for Baton Rouge and New Orleans shops"
    },
    {
      url: "subleaux.com",
      href: "https://subleaux.com",
      note: "Lease-takeover matching for LSU and Southern University students"
    },
    {
      url: "socials.colinlee.me",
      href: "https://socials.colinlee.me",
      note: "Socials hub with a local clock and project links"
    },
    {
      url: "jellyfin.colinlee.me",
      href: "https://jellyfin.colinlee.me",
      note: "Self-hosted on LEE-PC via Cloudflare Tunnel"
    },
    {
      url: "trybrainbreak.com",
      href: "https://trybrainbreak.com",
      note: "Client site · trybrainbreak.com"
    }
  ];

  const tabs = Array.prototype.slice.call(document.querySelectorAll("#project-index [role='tab']"));
  const plates = Array.prototype.slice.call(document.querySelectorAll(".plate"));
  const stageUrl = document.getElementById("stage-url");
  const stageVisit = document.getElementById("stage-visit");
  const stageNote = document.getElementById("stage-note");
  const stage = document.getElementById("project-stage");
  let activeProject = 0;

  function showProject(index) {
    const next = (index + projects.length) % projects.length;
    activeProject = next;
    const project = projects[next];
    tabs.forEach(function (tab, i) {
      const on = i === next;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    plates.forEach(function (plate, i) {
      const on = i === next;
      plate.classList.toggle("is-active", on);
      plate.hidden = !on;
    });
    if (stageUrl) stageUrl.textContent = project.url;
    if (stageVisit) stageVisit.href = project.href;
    if (stageNote) stageNote.textContent = project.note;
    if (stage && tabs[next]) stage.setAttribute("aria-labelledby", tabs[next].id);
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      showProject(Number(tab.getAttribute("data-project")));
    });
    tab.addEventListener("mouseenter", function () {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        showProject(Number(tab.getAttribute("data-project")));
      }
    });
  });

  document.addEventListener("keydown", function (event) {
    const work = document.getElementById("work");
    if (!work) return;
    const rect = work.getBoundingClientRect();
    const inView = rect.top < window.innerHeight * 0.7 && rect.bottom > 80;
    if (!inView) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      showProject(activeProject + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      showProject(activeProject - 1);
    }
  });

  showProject(0);

  const strip = document.querySelector(".flight-strip");
  const callsignEl = document.getElementById("flight-callsign");
  const altEl = document.getElementById("flight-alt");
  const posEl = document.getElementById("flight-pos");
  const obsEl = document.getElementById("flight-obs");
  const ageEl = document.getElementById("flight-age");
  const plot = document.getElementById("flight-plot");
  const dot = document.getElementById("flight-dot");
  const ring = document.getElementById("flight-ring");

  const MAP = { minLon: -125, maxLon: -66.5, minLat: 24.2, maxLat: 49.6, w: 720, h: 400 };

  function projectPoint(lat, lon) {
    const x = ((lon - MAP.minLon) / (MAP.maxLon - MAP.minLon)) * MAP.w;
    const y = ((MAP.maxLat - lat) / (MAP.maxLat - MAP.minLat)) * MAP.h;
    return { x: x, y: y };
  }

  function formatCoord(lat, lon) {
    const ns = lat >= 0 ? "N" : "S";
    const ew = lon >= 0 ? "E" : "W";
    return Math.abs(lat).toFixed(2) + "°" + ns + "  " + Math.abs(lon).toFixed(2) + "°" + ew;
  }

  function ageLabel(ts) {
    const age = Date.now() - ts;
    if (!isFinite(age) || age < 0) return "updated just now";
    const mins = Math.floor(age / 60000);
    if (mins < 1) return "updated just now";
    if (mins === 1) return "updated 1m ago";
    return "updated " + mins + "m ago";
  }

  function setFlightFallback() {
    if (strip) strip.classList.remove("is-live");
    if (callsignEl) callsignEl.textContent = "—";
    if (altEl) altEl.textContent = "—";
    if (posEl) posEl.textContent = "—";
    if (obsEl) obsEl.textContent = "No matching flight right now";
    if (ageEl) ageEl.textContent = "Offline";
    if (plot) plot.setAttribute("hidden", "");
  }

  function setFlightLive(data) {
    const lat = Number(data.lat);
    const lon = Number(data.lon);
    const alt = Number(data.alt_ft);
    const ts = Number(data.ts);
    if (strip) strip.classList.add("is-live");
    if (callsignEl) callsignEl.textContent = String(data.callsign);
    if (altEl) altEl.textContent = isFinite(alt) ? alt.toLocaleString("en-US") + " ft" : "—";
    if (posEl) posEl.textContent = isFinite(lat) && isFinite(lon) ? formatCoord(lat, lon) : "—";
    if (obsEl) {
      obsEl.textContent = isFinite(ts) ? ageLabel(ts) : "Live";
      if (isFinite(ts)) obsEl.setAttribute("data-ts", String(ts));
    }
    if (ageEl) ageEl.textContent = isFinite(ts) ? ageLabel(ts) : "Live";
    if (plot && dot && ring && isFinite(lat) && isFinite(lon)) {
      const pt = projectPoint(lat, lon);
      dot.setAttribute("cx", pt.x.toFixed(1));
      dot.setAttribute("cy", pt.y.toFixed(1));
      ring.setAttribute("cx", pt.x.toFixed(1));
      ring.setAttribute("cy", pt.y.toFixed(1));
      plot.removeAttribute("hidden");
    }
  }

  function loadFlight() {
    const ctrl = new AbortController();
    const timer = window.setTimeout(function () { ctrl.abort(); }, 4000);
    fetch("/api/flight", { signal: ctrl.signal, headers: { accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("offline");
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.callsign || data.alt_ft == null) {
          setFlightFallback();
          return;
        }
        setFlightLive(data);
      })
      .catch(function () {
        setFlightFallback();
      })
      .then(function () {
        window.clearTimeout(timer);
      });
  }

  setFlightFallback();
  loadFlight();
  window.setInterval(loadFlight, 60000);
  window.setInterval(function () {
    if (!strip || !strip.classList.contains("is-live") || !obsEl) return;
    const current = obsEl.getAttribute("data-ts");
    if (current) {
      const label = ageLabel(Number(current));
      obsEl.textContent = label;
      if (ageEl) ageEl.textContent = label;
    }
  }, 30000);

  const contactForm = document.querySelector("#contact form");
  const formStatus = document.getElementById("form-status");
  let turnstileWidget = null;
  let formStatusTimer = 0;

  function showFormMessage(text, type) {
    if (!formStatus) return;
    formStatus.hidden = false;
    formStatus.className = "form-status " + type;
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
    const box = document.getElementById("turnstile-box");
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
      theme: "dark"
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

  if (reduceMotion) {
    document.documentElement.classList.add("reduce-motion");
  }
})();
