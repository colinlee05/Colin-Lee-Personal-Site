(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-list a"));
  const sections = ["about", "projects", "interests", "background", "contact"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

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
      note: "Websites for local shops in Baton Rouge and New Orleans."
    },
    {
      url: "subleaux.com",
      href: "https://subleaux.com",
      note: "Helps LSU and Southern students find someone to take over a lease."
    },
    {
      url: "alumshift.vexel.wtf",
      href: "https://alumshift.vexel.wtf",
      note: "A graduation checklist that shows when school email, files, and student discounts expire."
    },
    {
      url: "socials.colinlee.me",
      href: "https://socials.colinlee.me",
      note: "A simple page that gathers my social links and projects in one place."
    },
    {
      url: "trybrainbreak.com",
      href: "https://trybrainbreak.com",
      note: "A mental wellness guide built around film, music, art, and writing, made with Andrew Davis."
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
    const work = document.getElementById("projects");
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

  document.querySelectorAll("[data-interest-stage]").forEach(function (stage) {
    const card = stage.closest(".interest-card");
    if (!card) return;
    const views = Array.prototype.slice.call(stage.querySelectorAll(".interest-view"));
    const buttons = Array.prototype.slice.call(card.querySelectorAll(".interest-view-btn"));
    if (!views.length || !buttons.length) return;

    const caption = card.querySelector("[data-interest-caption]");
    const credit = card.querySelector("[data-interest-credit]");
    const creditBank = card.querySelector("[data-interest-credits]");

    function showView(index) {
      views.forEach(function (view, i) {
        const on = i === index;
        view.classList.toggle("is-active", on);
        view.setAttribute("aria-hidden", on ? "false" : "true");
      });
      buttons.forEach(function (button, i) {
        const on = i === index;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const activeButton = buttons[index];
      if (caption && activeButton && activeButton.getAttribute("data-caption")) {
        caption.textContent = activeButton.getAttribute("data-caption");
      }
      if (credit && creditBank) {
        const nextCredit = creditBank.querySelector('[data-credit="' + index + '"]');
        if (nextCredit) credit.innerHTML = nextCredit.innerHTML;
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        showView(Number(button.getAttribute("data-view")));
      });
    });

    showView(0);
  });

  document.querySelectorAll("[data-portrait]").forEach(function (figure) {
    const views = Array.prototype.slice.call(figure.querySelectorAll(".portrait-view"));
    const buttons = Array.prototype.slice.call(figure.querySelectorAll(".portrait-view-btn"));
    const caption = figure.querySelector("[data-portrait-caption]");
    if (!views.length || !buttons.length) return;

    function showPortrait(index) {
      views.forEach(function (view, i) {
        const on = i === index;
        view.classList.toggle("is-active", on);
        view.setAttribute("aria-hidden", on ? "false" : "true");
      });
      buttons.forEach(function (button, i) {
        const on = i === index;
        button.classList.toggle("is-active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const activeButton = buttons[index];
      if (caption && activeButton && activeButton.getAttribute("data-caption")) {
        caption.textContent = activeButton.getAttribute("data-caption");
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        showPortrait(Number(button.getAttribute("data-view")));
      });
    });

    showPortrait(0);
  });

  if (reduceMotion) {
    document.documentElement.classList.add("reduce-motion");
  }
})();
