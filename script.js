(() => {
  const body = document.body;
  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const siteNav = document.querySelector(".site-nav");
  const revealItems = [...document.querySelectorAll("[data-reveal]")];
  const practiceItems = [...document.querySelectorAll("[data-practice]")];
  const feedback = document.querySelector("[data-form-feedback]");

  document.querySelectorAll("[data-current-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 24);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeMenu = () => {
    siteNav?.classList.remove("is-open");
    menuToggle?.setAttribute("aria-expanded", "false");
    body.classList.remove("is-menu-open");
  };

  menuToggle?.addEventListener("click", () => {
    const open = siteNav?.classList.toggle("is-open") ?? false;
    menuToggle.setAttribute("aria-expanded", String(open));
    body.classList.toggle("is-menu-open", open);
  });
  siteNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  if (revealItems.length && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: "0px 0px -48px" });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  const practicePreview = document.querySelector("[data-practice-preview]");
  let practiceSwapTimer;
  const practiceData = {
    research: {
      kicker: "01 / Evidence",
      title: "Research that makes the decision clearer.",
      body: "We turn scattered information into a reliable account of what is happening, why it matters, and what the evidence can support.",
      chips: ["Research design", "Data analysis", "Market intelligence"],
    },
    content: {
      kicker: "02 / Meaning",
      title: "Content that carries the argument.",
      body: "We shape findings into writing, reports, and communication systems that help the right people understand and act.",
      chips: ["Reports", "Editorial strategy", "Knowledge products"],
    },
    systems: {
      kicker: "03 / Structure",
      title: "Systems thinking for connected problems.",
      body: "We map relationships, constraints, and incentives before proposing a change, so the intervention fits the system it enters.",
      chips: ["Service design", "Systems mapping", "Design thinking"],
    },
    strategy: {
      kicker: "04 / Direction",
      title: "Strategy that holds under scrutiny.",
      body: "We give leaders a grounded way to choose priorities, allocate attention, and move with confidence when the path is unclear.",
      chips: ["Strategic planning", "Scenario work", "Advisory"],
    },
    delivery: {
      kicker: "05 / Delivery",
      title: "Programmes built to move.",
      body: "We convert direction into sequenced work with clear ownership, feedback loops, and the discipline to keep delivery honest.",
      chips: ["Programme design", "Project management", "Monitoring"],
    },
    digital: {
      kicker: "06 / Infrastructure",
      title: "Digital systems that serve the work.",
      body: "We design digital products and information systems around real operating needs, not technology for its own sake.",
      chips: ["Digital strategy", "Web platforms", "Information systems"],
    },
    policy: {
      kicker: "07 / Framework",
      title: "Policy and legal advice with context.",
      body: "We help organisations read the frameworks around their decisions and identify a responsible path through them.",
      chips: ["Policy analysis", "Regulatory context", "Legal advisory"],
    },
  };

  const renderPractice = (key) => {
    const data = practiceData[key];
    if (!data || !practicePreview) return;
    practiceItems.forEach((item) => {
      const active = item.dataset.practice === key;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    practicePreview.classList.add("is-swapping");
    window.clearTimeout(practiceSwapTimer);
    practiceSwapTimer = window.setTimeout(() => {
      practicePreview.innerHTML = `
      <p class="preview-kicker">${data.kicker}</p>
      <h3>${data.title}</h3>
      <p>${data.body}</p>
      <div class="preview-meta">${data.chips.map((chip) => `<span class="meta-chip">${chip}</span>`).join("")}</div>
      `;
      requestAnimationFrame(() => practicePreview.classList.remove("is-swapping"));
    }, 120);
  };
  practiceItems.forEach((item) => item.addEventListener("click", () => renderPractice(item.dataset.practice)));
  if (practiceItems.length) renderPractice(practiceItems[0].dataset.practice);

  const argumentSteps = [...document.querySelectorAll(".argument-step")];
  if (argumentSteps.length && "IntersectionObserver" in window) {
    const argumentObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-active", entry.isIntersecting));
    }, { threshold: .55 });
    argumentSteps.forEach((step) => argumentObserver.observe(step));
  }

  const contactForm = document.querySelector(".inquiry-form");
  if (contactForm && window.BereconsFormSubmit) {
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      const submit = contactForm.querySelector("button[type='submit']");
      const data = Object.fromEntries(new FormData(contactForm).entries());
      const originalLabel = submit?.textContent || "Send inquiry";
      if (submit) { submit.disabled = true; submit.textContent = "Sending…"; }
      if (feedback) { feedback.className = "form-feedback"; feedback.textContent = "Sending your inquiry…"; }
      try {
        await window.BereconsFormSubmit.submitPayload({
          formType: "contact-inquiry",
          subject: `[Berecons] Contact Inquiry - ${data.organisation || data.name || "Contact"}`,
          replyTo: data.email || "",
          submittedFrom: window.location.href,
          data,
        });
        contactForm.reset();
        if (feedback) { feedback.classList.add("is-success"); feedback.textContent = "Your inquiry has been sent."; }
      } catch (error) {
        if (feedback) { feedback.classList.add("is-error"); feedback.textContent = error instanceof Error ? error.message : "Submission failed. Try again."; }
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = originalLabel; }
      }
    });
  }

  const briefForm = document.querySelector(".brief-form");
  if (briefForm && window.BereconsFormSubmit) {
    briefForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!briefForm.reportValidity()) return;
      const submit = briefForm.querySelector("button[type='submit']");
      const data = Object.fromEntries(new FormData(briefForm).entries());
      const originalLabel = submit?.textContent || "Send project brief";
      if (submit) { submit.disabled = true; submit.textContent = "Sending…"; }
      if (feedback) { feedback.className = "form-feedback"; feedback.textContent = "Sending your brief…"; }
      try {
        await window.BereconsFormSubmit.submitPayload({
          formType: "website-development-questionnaire",
          subject: `[Berecons] Project Brief - ${data.client_name || "Client"}`,
          replyTo: data.contact_email || "",
          submittedFrom: window.location.href,
          data,
        });
        briefForm.reset();
        if (feedback) { feedback.classList.add("is-success"); feedback.textContent = "Your project brief has been sent."; }
      } catch (error) {
        if (feedback) { feedback.classList.add("is-error"); feedback.textContent = error instanceof Error ? error.message : "Submission failed. Try again."; }
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = originalLabel; }
      }
    });
  }
})();
