(() => {
  "use strict";
  document.body.classList.add("js-enabled");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 800px)");
  const menu = document.querySelector("#menu-toggle");
  const nav = document.querySelector("#site-nav");
  const motionAllowed = () => !reducedMotion.matches;

  function setMenu(open, restoreFocus = false) {
    menu.setAttribute("aria-expanded", String(open));
    menu.querySelector("span").textContent = open ? "Close" : "Menu";
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    nav.inert = mobile.matches && !open;
    document.querySelector("main").inert = open;
    document.querySelector("footer").inert = open;
    if (restoreFocus) menu.focus();
  }
  menu.hidden = false;
  menu.addEventListener("click", () =>
    setMenu(menu.getAttribute("aria-expanded") !== "true"),
  );
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (menu.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") setMenu(false, true);
    if (event.key === "Tab") {
      const controls = [menu, ...nav.querySelectorAll("a")];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  mobile.addEventListener("change", () => setMenu(false));
  nav.inert = mobile.matches;

  const practices = [...document.querySelectorAll(".practice")];
  const practiceStates = new Map();
  const photos = [...document.querySelectorAll(".practice-photo")];
  let photoRequest = 0;

  async function showPractice(item) {
    const request = ++photoRequest;
    document.querySelector(".active-practice-label").textContent =
      item.querySelector("h3").textContent;
    document.querySelector(".active-practice-count").textContent =
      `${String(Number(item.dataset.practice) + 1).padStart(2, "0")} / 07`;
    // Mobile uses the image inside the disclosure, so leave the hidden preview idle.
    if (mobile.matches) return;
    const current = photos.find((photo) =>
      photo.classList.contains("is-active"),
    );
    if (current.getAttribute("src") === item.dataset.image) return;
    const next = photos.find((photo) => photo !== current);
    next.loading = "eager";
    next.src = item.dataset.image;
    next.style.objectPosition = item.dataset.imagePosition;
    try {
      await next.decode();
    } catch {
      return;
    }
    if (request !== photoRequest) return;
    current.alt = "";
    current.setAttribute("aria-hidden", "true");
    next.alt = item.dataset.imageAlt;
    next.removeAttribute("aria-hidden");
    next.classList.add("is-active");
    current.classList.remove("is-active");
  }

  function setPractice(item, open, instant = false) {
    const state = practiceStates.get(item);
    state.target = open;
    const start = item.getBoundingClientRect().height;
    state.animation?.cancel();
    state.animation = null;
    item.dataset.expanded = String(open);
    if (open) {
      item.open = true;
      showPractice(item);
    }
    const finish = () => {
      item.open = state.target;
      item.style.height = "";
      item.style.overflow = "";
      state.animation = null;
    };
    if (instant || !motionAllowed() || !item.open) {
      finish();
      return;
    }
    const summaryHeight = item
      .querySelector("summary")
      .getBoundingClientRect().height;
    const bodyHeight = open
      ? item.querySelector(".practice-body").getBoundingClientRect().height
      : 0;
    const border =
      parseFloat(getComputedStyle(item).borderTopWidth) +
      parseFloat(getComputedStyle(item).borderBottomWidth);
    const end = summaryHeight + bodyHeight + border;
    item.style.overflow = "clip";
    item.style.height = `${start}px`;
    state.animation = item.animate(
      [{ height: `${start}px` }, { height: `${end}px` }],
      {
        duration: 380,
        easing: "cubic-bezier(.22,1,.36,1)",
      },
    );
    state.animation.onfinish = finish;
  }

  practices.forEach((practice) => {
    practiceStates.set(practice, { target: practice.open, animation: null });
    practice.dataset.expanded = String(practice.open);
    // Keep native details as the no-JavaScript fallback; manage the transition here.
    practice.removeAttribute("name");
    practice.querySelector("summary").addEventListener("click", (event) => {
      event.preventDefault();
      const open = !practiceStates.get(practice).target;
      const instant = event.detail === 0;
      if (open)
        practices.forEach((other) => {
          if (other !== practice && practiceStates.get(other).target)
            setPractice(other, false, instant);
        });
      setPractice(practice, open, instant);
    });
  });
  const settlePractices = () =>
    practices.forEach((item) => {
      const state = practiceStates.get(item);
      if (state.animation) setPractice(item, state.target, true);
    });
  window.addEventListener("resize", settlePractices, { passive: true });
  mobile.addEventListener("change", () => {
    if (mobile.matches) return;
    const selected = practices.find((item) => practiceStates.get(item).target);
    if (selected) showPractice(selected);
  });
  reducedMotion.addEventListener("change", settlePractices);

  const video = document.querySelector(".hero-video");
  let heroVisible = true;
  const saveData = Boolean(navigator.connection?.saveData);
  const syncVideo = () => {
    if (
      saveData ||
      reducedMotion.matches ||
      !heroVisible ||
      document.hidden ||
      !document.documentElement.classList.contains("hero-media-ready")
    ) {
      video.pause();
      return;
    }
    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    video.play().catch(() => {});
  };
  video.addEventListener("playing", () => {
    video.classList.add("is-playing");
  });
  video.addEventListener("error", () => {
    video.classList.remove("is-playing");
    // Keep the poster visible if video playback is unavailable.
  });
  reducedMotion.addEventListener("change", syncVideo);
  document.addEventListener("visibilitychange", () => {
    if (!saveData) syncVideo();
  });
  document.addEventListener("berecons:hero-media-ready", syncVideo);
  if (!saveData) {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([entry]) => {
          heroVisible = entry.isIntersecting;
          syncVideo();
        },
        { threshold: 0 },
      ).observe(document.querySelector(".hero"));
    } else syncVideo();
  }
  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
  });
})();
