/* Berecons — site behaviour. Physical motion personality: springs for
   entries/state, ease-snap for hover/utility. Small and dependency-free. */

(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function header() {
    const el = document.querySelector(".site-header");
    if (!el) return;
    const sync = () => el.classList.toggle("is-solid", window.scrollY > 24);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
  }

  function menu() {
    const btn = document.querySelector(".menu-btn");
    const nav = document.querySelector(".nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      btn.textContent = open ? "Close" : "Menu";
    });
    nav.querySelectorAll(".nav-link").forEach((link) =>
      link.addEventListener("click", () => {
        nav.classList.remove("is-open");
        btn.textContent = "Menu";
      })
    );
  }

  /* ── Accordions: [data-group] holds [data-item]s. One open at a time. ── */
  function accordions() {
    document.querySelectorAll("[data-group]").forEach((group) => {
      const items = [...group.querySelectorAll("[data-item]")];
      items.forEach((item) => {
        const trigger = item.querySelector("[data-trigger]");
        if (!trigger) return;
        trigger.addEventListener("click", () => {
          const willOpen = !item.classList.contains("is-open");
          items.forEach((other) => {
            other.classList.remove("is-open");
            other.querySelector("[data-trigger]")?.setAttribute("aria-expanded", "false");
          });
          if (willOpen) {
            item.classList.add("is-open");
            trigger.setAttribute("aria-expanded", "true");
          }
        });
      });
    });
  }

  /* ── Scroll reveal (fade-up-deblur) + connector-line / photo triggers ── */
  function reveals() {
    const items = document.querySelectorAll("[data-reveal], .process-list, .photo-break");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    items.forEach((el) => io.observe(el));
  }

  function counters() {
    const els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    const settle = (el) => (el.textContent = `${el.dataset.count}${el.dataset.suffix || ""}`);
    if (reduced.matches || !("IntersectionObserver" in window)) {
      els.forEach(settle);
      return;
    }
    const run = (el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const from = target > 1900 ? target - 30 : 0;
      const start = performance.now();
      const duration = 1100;
      const tick = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.round(from + (target - from) * eased)}${suffix}`;
        if (t < 1) requestAnimationFrame(tick);
        else settle(el);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    els.forEach((el) => {
      settle(el);
      io.observe(el);
    });
  }

  /* ── Button ripple (Signature Micro-Animation #3, universal) ─────────── */
  function ripples() {
    if (reduced.matches) return;
    document.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        const rect = btn.getBoundingClientRect();
        const ripple = document.createElement("span");
        ripple.className = "btn-ripple";
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
        btn.appendChild(ripple);
        ripple.addEventListener("animationend", () => ripple.remove());
      });
    });
  }

  /* ── Mini-nav scroll spy (capabilities page) ──────────────────────────── */
  function miniNav() {
    const links = [...document.querySelectorAll(".mini-nav a")];
    if (!links.length) return;
    const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
    if (!("IntersectionObserver" in window)) return;
    const activate = (id) => links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) activate(entry.target.id); }),
      { rootMargin: "-45% 0px -45% 0px" }
    );
    sections.forEach((s) => io.observe(s));
    links.forEach((link) =>
      link.addEventListener("click", (event) => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
      })
    );
  }

  /* ── Ambient particle network — the hero's sole focal visual ──────────── */
  function network(canvas) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const zone = canvas.parentElement;
    const density = Number(canvas.dataset.density || 64);
    const linkDistance = Number(canvas.dataset.linkDistance || 120);

    let width = 0, height = 0, dpr = 1, nodes = [], frame = 0, visible = false;
    let pointer = { x: -9999, y: -9999, active: false };

    function seed() {
      const count = window.innerWidth < 720 ? Math.round(density * 0.55) : density;
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        r: Math.random() * 1.4 + 0.6,
      }));
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function paintStatic() {
      ctx.clearRect(0, 0, width, height);
      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.fillStyle = "rgba(56,206,187,0.55)";
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20 || n.x > width + 20) n.vx *= -1;
        if (n.y < -20 || n.y > height + 20) n.vy *= -1;
        if (pointer.active) {
          const dx = n.x - pointer.x, dy = n.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.01 && dist < 130) {
            const force = ((130 - dist) / 130) * 0.05;
            n.x += (dx / dist) * force;
            n.y += (dy / dist) * force;
          }
        }
      });
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist > linkDistance) continue;
          ctx.strokeStyle = `rgba(56,206,187,${(1 - dist / linkDistance) * 0.28})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      nodes.forEach((n) => {
        ctx.beginPath();
        ctx.fillStyle = "rgba(238,240,243,0.75)";
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
    }

    function start() {
      if (reduced.matches) return paintStatic();
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    resize();
    if (reduced.matches) paintStatic();
    window.addEventListener("resize", () => {
      resize();
      if (reduced.matches) paintStatic();
    });

    if (zone) {
      zone.addEventListener("pointermove", (e) => {
        const rect = canvas.getBoundingClientRect();
        pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      });
      zone.addEventListener("pointerleave", () => (pointer.active = false));
    }

    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 }
    ).observe(canvas);

    reduced.addEventListener("change", () => (reduced.matches ? (stop(), paintStatic()) : start()));
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
  }

  function boot() {
    header();
    menu();
    accordions();
    reveals();
    counters();
    ripples();
    miniNav();
    document.querySelectorAll("[data-network]").forEach(network);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
