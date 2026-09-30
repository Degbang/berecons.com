/* Entry preloader: drives the intro sequence —
   1. the same canvas that will become the full mark starts clipped down to
      just its icon window; the Berecons icon assembles out of connected
      points (via design/constellation.js) inside that window and briefly
      holds.
   2. that clip opens — no element swap — so "berec" and "ns" grow in
      around the icon that was already there. It stands big, in the hero,
      standing in for the video, while the homepage appears behind it —
      header chrome first, no logo yet.
   3. once settled, the mark is flattened to a clean image and that same
      canvas slides home (measured against the live header) into its
      resting place as the site brand while the hero video slides into
      place at the same time, on the same slow transition, so the two read
      as one continuous move.
   Plays every visit. Reduced motion, keyboard use, and failures reveal the
   page immediately rather than blocking it. */
(() => {
  "use strict";

  const root = document.documentElement;
  const overlay = document.getElementById("preloader");
  const canvas = document.getElementById("preloader-canvas");
  const markEl = document.getElementById("preloader-mark");
  const tagline = document.getElementById("preloader-tagline");

  if (
    !overlay ||
    !canvas ||
    !canvas.getContext ||
    !markEl ||
    !tagline ||
    !window.BereconsConstellation
  ) {
    root.classList.add("brand-arrived", "hero-media-ready", "hero-ready");
    overlay?.remove();
    return;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let finished = false;
  let engine;
  let watchdog;

  function revealMedia() {
    root.classList.add("hero-media-ready");
    document.dispatchEvent(new Event("berecons:hero-media-ready"));
  }

  function flyMarkHome(el) {
    const target = document.querySelector(".site-header .brand img");
    const from = el.getBoundingClientRect();
    const to = target?.getBoundingClientRect();
    if (!to || !to.width || !from.width) return Promise.resolve();

    const scale = to.width / from.width;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    return new Promise((resolve) => {
      let done = false;
      const finishFlight = () => {
        if (done) return;
        done = true;
        el.removeEventListener("transitionend", onEnd);
        resolve();
      };
      const onEnd = (event) => {
        if (event.propertyName === "transform") finishFlight();
      };
      el.addEventListener("transitionend", onEnd);
      el.style.transition = "transform 2100ms cubic-bezier(0.22, 1, 0.36, 1)";
      requestAnimationFrame(() => {
        el.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scale})`;
      });
      setTimeout(finishFlight, 2200);
    });
  }

  function finish(immediate = false) {
    if (finished) return;
    finished = true;
    clearTimeout(watchdog);
    engine?.stop();
    document.removeEventListener("keydown", skip);
    document.removeEventListener("focusin", skip);
    reduced.removeEventListener("change", onReducedMotion);
    if (immediate) root.classList.add("intro-skipped");
    revealMedia();
    root.classList.add("brand-arrived", "hero-ready");
    overlay.classList.add("is-done");
    root.classList.remove("preloader-lock");
    if (immediate) overlay.remove();
    else setTimeout(() => overlay.remove(), 300);
  }

  const skip = () => finish(true);
  const onReducedMotion = () => {
    if (reduced.matches) skip();
  };

  if (reduced.matches) {
    finish(true);
    return;
  }

  try {
    root.classList.add("preloader-lock", "preloader-intro");
    watchdog = setTimeout(skip, 10000);
    document.addEventListener("keydown", skip);
    document.addEventListener("focusin", skip);
    reduced.addEventListener("change", onReducedMotion);

    // Do not wait for every page asset or for the background video.
    const pageReady = new Promise((resolve) => {
      if (document.readyState !== "loading") return resolve();
      document.addEventListener("DOMContentLoaded", resolve, { once: true });
    });

    engine = window.BereconsConstellation.create(canvas, { reduced: false });
    if (!engine) throw new Error("constellation setup failed");

    (async () => {
      // Gather: independent points become the connected icon, inside the
      // clipped window of the one mark that will become the full logo.
      overlay.classList.add("is-mark-visible");
      engine.play();
      await Promise.all([wait(1700), pageReady]);
      if (finished) return;

      // Resolve: the same clip opens so "berec" and "ns" grow in around
      // the icon. Let that finish, then hold it there — this is the
      // moment standing in for the video, it should be seen, not blown
      // past.
      overlay.classList.add("is-mark-open");
      await wait(1750);
      if (finished) return;
      engine.stop();
      engine.renderFlat();

      // Handoff: the video displays while the mark moves home to the
      // header, both on the same slow transition, so the two reads as one
      // continuous move rather than a swap.
      overlay.classList.add("is-revealing");
      revealMedia();
      const flight = flyMarkHome(markEl);
      await wait(700);
      if (finished) return;
      root.classList.add("hero-ready");
      root.classList.remove("preloader-lock");

      await flight;
      if (finished) return;
      root.classList.add("brand-arrived");
      overlay.classList.add("is-mark-leaving");
      await wait(550);
      finish();
    })().catch((err) => {
      console.error("Preloader sequence failed, skipping:", err);
      finish(true);
    });
  } catch (err) {
    console.error("Preloader failed, skipping:", err);
    finish(true);
  }
})();
