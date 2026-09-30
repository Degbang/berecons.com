/* Progressive motion enhancement. No animation libraries or scroll interception. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const allowed = () => !reduced.matches;

  // Release the entrance masks so the display face's descenders can overlap.
  document.querySelectorAll(".hero-line > span").forEach((line) => {
    line.addEventListener(
      "animationend",
      () => {
        line.parentElement.classList.add("has-entered");
      },
      { once: true },
    );
  });

  document.querySelectorAll(".site-nav>a").forEach((link, index) => {
    link.style.setProperty("--nav-index", index);
  });
  document.addEventListener("keydown", () =>
    document.body.classList.add("keyboard-input"),
  );
  document.addEventListener(
    "pointerdown",
    () => document.body.classList.remove("keyboard-input"),
    { passive: true },
  );

  // Reveal related content as groups, so every sentence remains readable as a unit.
  const revealSelectors = [
    "section .section-label",
    ".intro-bottom>*",
    ".practice-snapshot>div",
    ".intro-cover",
    ".section-heading-row>p",
    ".capability-visual",
    ".practice",
    ".capabilities-bottom",
    ".approach-items article",
    ".approach-content>.text-link",
    ".conversation-action",
    ".conversation-arrow",
    ".conversation-inner>p",
    ".footer-top>*",
    ".footer-bottom",
  ];
  document
    .querySelectorAll(revealSelectors.join(","))
    .forEach((element) => element.setAttribute("data-reveal", ""));
  document
    .querySelectorAll(".practice-snapshot, .footer-top")
    .forEach((group) => {
      [...group.children].forEach((child, index) =>
        child.style.setProperty(
          "--reveal-delay",
          `${Math.min(index, 3) * 80}ms`,
        ),
      );
    });

  const reveals = [...document.querySelectorAll("[data-reveal]")];
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const element = entry.target;
          if (!allowed() || element.contains(document.activeElement)) {
            element.classList.add("is-visible");
          } else if (entry.intersectionRatio >= 0.18) {
            element.classList.add("is-visible");
          } else if (entry.intersectionRatio <= 0.06) {
            element.dataset.revealSide =
              entry.boundingClientRect.top < 0 ? "above" : "below";
            element.classList.remove("is-visible");
          }
        });
      },
      { threshold: [0, 0.06, 0.18] },
    );
    reveals.forEach((element) => {
      if (allowed()) element.classList.add("reveal-ready");
      revealObserver.observe(element);
    });
  }

  // Reveal focused content immediately rather than delaying keyboard navigation.
  document.addEventListener("focusin", (event) => {
    let element = event.target;
    while (element && element !== document.body) {
      if (element.matches?.("[data-reveal]"))
        element.classList.add("is-visible");
      element = element.parentElement;
    }
  });

  const stopMotion = () => {
    if (allowed()) return;
    reveals.forEach((element) => element.classList.add("is-visible"));
  };
  reduced.addEventListener("change", stopMotion);
})();
