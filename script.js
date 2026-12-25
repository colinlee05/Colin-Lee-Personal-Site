(function () {
  const html = document.documentElement;
  const body = document.body;
  const hamburger = document.querySelector(".hamburger");
  const navLinks = document.querySelector(".nav-links");
  const darkModeToggle = document.getElementById("dark-mode-toggle");
  const header = document.getElementById("header");

  function isDark() {
    return html.classList.contains("dark-mode") || body.classList.contains("dark-mode");
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    html.classList.toggle("dark-mode", dark);
    body.classList.toggle("dark-mode", dark);
    if (darkModeToggle) {
      darkModeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    }
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch (err) { /* private mode */ }
    if (typeof turnstileWidget !== "undefined" && window.turnstile && turnstileWidget != null && turnstileWidget !== "local") {
      window.turnstile.remove(turnstileWidget);
      turnstileWidget = null;
      ensureTurnstile();
    }
  }

  if (darkModeToggle) {
    darkModeToggle.addEventListener("click", function () {
      applyTheme(isDark() ? "light" : "dark");
    });
  }

  function closeMenu() {
    if (!hamburger || !navLinks) return;
    hamburger.setAttribute("aria-expanded", "false");
    hamburger.setAttribute("aria-label", "Open menu");
    navLinks.classList.remove("active");
    body.classList.remove("nav-open");
  }

  if (hamburger && navLinks) {
    hamburger.addEventListener("click", function () {
      const expanded = hamburger.getAttribute("aria-expanded") === "true";
      hamburger.setAttribute("aria-expanded", expanded ? "false" : "true");
      hamburger.setAttribute("aria-label", expanded ? "Open menu" : "Close menu");
      navLinks.classList.toggle("active", !expanded);
      body.classList.toggle("nav-open", !expanded);
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  const funFactBtn = document.getElementById("fun-fact-btn");
  const funFact = document.getElementById("fun-fact");
  if (funFactBtn && funFact) {
    funFactBtn.addEventListener("click", function () {
      funFact.classList.toggle("hidden");
    });
  }

  const passwordInput = document.getElementById("password-input");
  const strengthBar = document.getElementById("strength-bar");
  const strengthText = document.getElementById("strength-text");

  function assessPasswordStrength(password) {
    let strength = 0;
    const passLength = password.length;
    if (passLength < 8) strength = 0;
    else if (passLength < 12) strength = 1;
    else strength = 2;

    if (strength > 0) {
      if (password.match(/[a-z]/)) strength++;
      if (password.match(/[A-Z]/)) strength++;
      if (password.match(/[0-9]/)) strength++;
      if (password.match(/[^a-zA-Z0-9]/)) strength++;
    }

    switch (strength) {
      case 0:
      case 1:
        return { level: "Weak", color: "#c0392b", width: 25 };
      case 2:
      case 3:
        return { level: "Medium", color: "#d68910", width: 66 };
      case 4:
      case 5:
      case 6:
        return { level: "Strong", color: "#1e8449", width: 100 };
      default:
        return { level: "Weak", color: "#c0392b", width: 0 };
    }
  }

  if (passwordInput && strengthBar && strengthText) {
    passwordInput.addEventListener("input", function () {
      const password = passwordInput.value;
      if (password.length === 0) {
        strengthBar.style.width = "0%";
        strengthText.textContent = "";
        return;
      }
      const result = assessPasswordStrength(password);
      strengthBar.style.width = result.width + "%";
      strengthBar.style.backgroundColor = result.color;
      strengthText.textContent = "Strength: " + result.level;
      strengthText.style.color = result.color;
    });
  }

  const backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    window.addEventListener("scroll", function () {
      backToTop.classList.toggle("visible", window.scrollY > 300);
    }, { passive: true });

    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  let lastScrollTop = 0;
  if (header) {
    window.addEventListener("scroll", function () {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      if (window.innerWidth <= 980) {
        if (scrollTop > lastScrollTop && scrollTop > 120 && !body.classList.contains("nav-open")) {
          header.classList.add("hidden");
        } else {
          header.classList.remove("hidden");
        }
      } else {
        header.classList.remove("hidden");
      }
      lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
    }, { passive: true });
  }

  const contactForm = document.querySelector("#contact form");
  const formStatus = document.getElementById("form-status");
  let turnstileWidget = null;
  let formStatusTimer = 0;

  applyTheme(isDark() ? "dark" : "light");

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
      theme: isDark() ? "dark" : "light",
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
          body: formData,
        });

        if (response.ok) {
          try {
            const data = await response.json();
            if (data.success) {
              showFormMessage("Message successfully sent! 👍", "success");
              contactForm.reset();
            } else {
              showFormMessage("Message not delivered. Please try again. ⚠️", "error");
            }
          } catch (jsonError) {
            showFormMessage("Message successfully sent! 👍", "success");
            contactForm.reset();
          }
        } else {
          showFormMessage("Message not delivered. Please try again. ⚠️", "error");
        }
      } catch (error) {
        showFormMessage("Message not delivered. Please try again. ⚠️", "error");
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

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const progressBar = document.getElementById("scroll-progress-bar");

  function updateProgress() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    progressBar.style.width = (ratio * 100).toFixed(2) + "%";
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  if (!reduceMotion) {
    const scrollObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          scrollObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    document.querySelectorAll("main > section").forEach(function (section) {
      section.classList.add("fade-in-section");
      if (section.id === "about") section.classList.add("is-visible");
      scrollObserver.observe(section);
    });

    document.querySelectorAll(".reveal-card").forEach(function (card, index) {
      card.style.transitionDelay = ((index % 4) * 0.08) + "s";
      scrollObserver.observe(card);
    });
  } else {
    document.querySelectorAll(".reveal-card, main > section").forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  function setFlipped(card, flipped) {
    card.classList.toggle("is-flipped", flipped);
    card.querySelectorAll(".flip-cue").forEach(function (btn) {
      btn.setAttribute("aria-expanded", flipped ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-flip]").forEach(function (card) {
    card.addEventListener("click", function (event) {
      if (event.target.closest("a, input, textarea, label, button.btn-cta")) return;
      const cue = event.target.closest(".flip-cue");
      if (cue || event.target === card || event.target.closest(".flip-face")) {
        if (event.target.closest("a, input, textarea")) return;
        setFlipped(card, !card.classList.contains("is-flipped"));
      }
    });

    card.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (event.target.closest("a, input, textarea, .flip-cue")) return;
      if (event.target === card) {
        event.preventDefault();
        setFlipped(card, !card.classList.contains("is-flipped"));
      }
    });
  });

  const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion;
  if (canTilt) {
    document.querySelectorAll("[data-flip]").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        if (card.classList.contains("is-flipped")) return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const tiltY = ((x - 0.5) * 10).toFixed(2);
        const tiltX = ((0.5 - y) * 8).toFixed(2);
        card.style.setProperty("--tilt-x", tiltX + "deg");
        card.style.setProperty("--tilt-y", tiltY + "deg");
        card.style.setProperty("--sheen-x", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--sheen-y", (y * 100).toFixed(1) + "%");
        card.classList.add("is-tilting");
      });
      card.addEventListener("pointerleave", function () {
        card.classList.remove("is-tilting");
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      });
    });
  }

  function flightHost() {
    return location.hostname === "colinlee.me" || location.hostname === "www.colinlee.me";
  }

  function formatCoord(lat, lon) {
    if (typeof lat !== "number" || typeof lon !== "number") return "";
    const ns = lat >= 0 ? "N" : "S";
    const ew = lon >= 0 ? "E" : "W";
    return Math.abs(lat).toFixed(2) + ns + " " + Math.abs(lon).toFixed(2) + ew;
  }

  function setAviationFallback() {
    const card = document.getElementById("aviation-card");
    const titleEl = document.getElementById("flight-title");
    const detailEl = document.getElementById("flight-detail");
    const backEl = document.getElementById("flight-back-detail");
    if (card) card.classList.remove("is-live");
    if (titleEl) titleEl.textContent = "Baton Rouge airspace";
    if (detailEl) detailEl.textContent = "KBTR · 30.45N 91.15W · standing by";
    if (backEl) {
      backEl.textContent = flightHost()
        ? "No live matching aircraft right now. Showing Baton Rouge airspace until /api/flight reports a callsign and altitude."
        : "Local preview shows Baton Rouge airspace. On colinlee.me this card reads live /api/flight callsign and altitude when a matching aircraft is overhead.";
    }
  }

  function showLiveFlight(data) {
    const card = document.getElementById("aviation-card");
    const titleEl = document.getElementById("flight-title");
    const detailEl = document.getElementById("flight-detail");
    const backEl = document.getElementById("flight-back-detail");
    const alt = Number(data.alt_ft);
    const coords = formatCoord(Number(data.lat), Number(data.lon));
    if (card) card.classList.add("is-live");
    if (titleEl) titleEl.textContent = String(data.callsign) + " · " + alt.toLocaleString("en-US") + " ft";
    if (detailEl) detailEl.textContent = coords ? "Live · near " + coords : "Live overhead telemetry";
    if (backEl) {
      backEl.textContent = String(data.callsign) + " is overhead at " + alt.toLocaleString("en-US") + " ft" + (coords ? " near " + coords : "") + ".";
    }
  }

  setAviationFallback();

  if (flightHost()) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(function () { ctrl.abort(); }, 3500);
    fetch("/api/flight", { signal: ctrl.signal })
      .then(function (res) {
        if (!res.ok) throw new Error("offline");
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.callsign || data.alt_ft == null) {
          setAviationFallback();
          return;
        }
        showLiveFlight(data);
      })
      .catch(function () {
        setAviationFallback();
      })
      .then(function () {
        window.clearTimeout(timer);
      });
  }
})();
