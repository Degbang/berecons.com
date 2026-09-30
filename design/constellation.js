/* Shared engine: rasterizes the full Berecons lockup — its own brand
   colours, no synthetic gradient needed — and scatters a sparse low-poly
   node network across its ink. Nodes fly in on springs and settle into a
   gentle drift, flexing their connecting lines: the mark assembling itself
   out of connected points. The preloader (design/preloader.js) shows only
   the icon window of this same canvas at first, via clip-path, then opens
   the clip to reveal the rest — one element becoming the full mark, never
   swapped for a different one. */
window.BereconsConstellation = (function () {
  "use strict";

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const MARK_SRC = "/assets/logo-blc-cropped.png";
  // The full lockup, at its native pixel dimensions.
  const MARK_CROP = { sx: 0, sy: 0, sw: 2549, sh: 865 };
  const MARK_ASPECT = MARK_CROP.sh / MARK_CROP.sw;

  function create(canvas, options) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const opts = Object.assign({ reduced: false }, options);

    let w = 0, h = 0, dpr = 1;
    let scene = null;
    let particles = [];
    let raf = 0;
    let running = false;
    let start = 0;
    let lastFrame = 0;

    const img = new Image();
    let imgReady = img.complete && img.naturalWidth > 0;
    img.onload = () => {
      imgReady = true;
      if (w) {
        resize();
        if (opts.reduced) renderStatic();
      }
    };
    img.src = MARK_SRC;

    function drawMark(gctx, boxW, boxH) {
      gctx.drawImage(
        img,
        MARK_CROP.sx, MARK_CROP.sy, MARK_CROP.sw, MARK_CROP.sh,
        0, 0, boxW, boxH
      );
    }

    function buildScene(boxW, boxH) {
      if (!imgReady) return null;
      const mask = document.createElement("canvas");
      mask.width = boxW;
      mask.height = boxH;
      const mctx = mask.getContext("2d");
      drawMark(mctx, boxW, boxH);
      const { data } = mctx.getImageData(0, 0, boxW, boxH);

      let minX = boxW, maxX = 0, minY = boxH, maxY = 0;
      for (let y = 0; y < boxH; y += 2) {
        for (let x = 0; x < boxW; x += 2) {
          if (data[(y * boxW + x) * 4 + 3] > 140) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) return null;

      const bboxW = maxX - minX;
      const bboxH = maxY - minY;
      const scale = Math.min((boxW * 0.9) / bboxW, (boxH * 0.9) / bboxH);
      const offsetX = (boxW - bboxW * scale) / 2;
      const offsetY = (boxH - bboxH * scale) / 2;

      const base = document.createElement("canvas");
      base.width = boxW;
      base.height = boxH;
      const bctx = base.getContext("2d");
      drawMark(bctx, boxW, boxH);

      // The full lockup is several letters plus an icon — many close but
      // separate shapes, not one bold connected stroke — so sampling runs
      // a little denser and edges reach a little further than a solid
      // glyph would need, to bridge those gaps into one network.
      const spacing = Math.max(bboxW, bboxH) / 18;
      const nodesLocal = [];
      for (let y = minY; y <= maxY; y += spacing) {
        for (let x = minX; x <= maxX; x += spacing) {
          const jx = clamp(x + (Math.random() - 0.5) * spacing * 0.65, 0, boxW - 1);
          const jy = clamp(y + (Math.random() - 0.5) * spacing * 0.65, 0, boxH - 1);
          if (Math.random() > 0.86) continue;
          if (data[(Math.round(jy) * boxW + Math.round(jx)) * 4 + 3] > 140) {
            nodesLocal.push({ x: jx, y: jy });
          }
        }
      }

      const nodes = nodesLocal.map((p) => ({
        x: offsetX + (p.x - minX) * scale,
        y: offsetY + (p.y - minY) * scale,
        hub: Math.random() < 0.16,
      }));

      const maxEdge = spacing * scale * 2.6;
      const edgeSet = new Set();
      const edges = [];
      nodes.forEach((a, i) => {
        const order = nodes
          .map((b, j) => [j, j === i ? Infinity : Math.hypot(a.x - b.x, a.y - b.y)])
          .sort((p, q) => p[1] - q[1]);
        for (let k = 0; k < 4; k++) {
          const [j, dist] = order[k];
          if (dist > maxEdge) continue;
          const key = i < j ? i + "-" + j : j + "-" + i;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push([i, j]);
          }
        }
      });

      return {
        baseCanvas: base,
        baseRect: { sx: minX, sy: minY, sw: bboxW, sh: bboxH, dx: offsetX, dy: offsetY, dw: bboxW * scale, dh: bboxH * scale },
        nodes,
        edges,
      };
    }

    function seedFrom(nodes) {
      return nodes.map((n) => {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.max(w, h) * (0.55 + Math.random() * 0.5);
        return {
          x: w / 2 + Math.cos(angle) * dist,
          y: h / 2 + Math.sin(angle) * dist,
          tx: n.x,
          ty: n.y,
          hub: n.hub,
          driftX: 0,
          driftY: 0,
          driftVX: (Math.random() - 0.5) * 0.4,
          driftVY: (Math.random() - 0.5) * 0.4,
          ease: 0.07 + Math.random() * 0.045,
        };
      });
    }

    function resize() {
      w = Math.max(canvas.getBoundingClientRect().width, 1);
      h = Math.max(w * MARK_ASPECT, 1);
      canvas.style.height = `${h}px`;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      scene = buildScene(Math.round(w), Math.round(h));
      if (!scene) return; // image still loading; onload will retry
      if (!particles.length) {
        particles = seedFrom(scene.nodes);
      } else {
        particles.forEach((p, i) => {
          const n = scene.nodes[i % scene.nodes.length];
          p.tx = n.x;
          p.ty = n.y;
        });
      }
    }

    /* Springs and damping below are tuned per 16.667ms (60fps) frame, then
       rescaled by actual dt so assembly speed and drift stay consistent
       regardless of the display's refresh rate. */
    function update(dt) {
      const steps = dt / 16.6667;
      const damping = Math.pow(0.94, steps);
      particles.forEach((p) => {
        p.driftVX += (Math.random() - 0.5) * 0.03 * steps;
        p.driftVY += (Math.random() - 0.5) * 0.03 * steps;
        p.driftVX *= damping;
        p.driftVY *= damping;
        p.driftX = clamp(p.driftX + p.driftVX * steps, -6, 6);
        p.driftY = clamp(p.driftY + p.driftVY * steps, -6, 6);
        const k = 1 - Math.pow(1 - p.ease, steps);
        p.x += (p.tx + p.driftX - p.x) * k;
        p.y += (p.ty + p.driftY - p.y) * k;
      });
    }

    function render(now) {
      if (!scene) return;
      ctx.clearRect(0, 0, w, h);

      const elapsed = now == null ? 999 : now - start;
      const baseOpacity = opts.reduced ? 1 : Math.min(elapsed / 550, 1);
      const eased = 1 - Math.pow(1 - baseOpacity, 3);

      ctx.globalAlpha = eased;
      const r = scene.baseRect;
      ctx.drawImage(scene.baseCanvas, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
      ctx.globalAlpha = 1;

      // Brand teal and yellow, not white — white nodes wash out against the
      // preloader's white background the moment drift carries them past
      // the mark's own ink.
      ctx.strokeStyle = "rgba(0, 173, 187, 0.75)";
      ctx.lineWidth = 0.9;
      scene.edges.forEach(([i, j]) => {
        const a = particles[i], b = particles[j];
        if (!a || !b) return;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      particles.forEach((p) => {
        ctx.beginPath();
        if (p.hub) {
          ctx.shadowColor = "rgba(247, 168, 27, 0.85)";
          ctx.shadowBlur = 6;
          ctx.fillStyle = "rgba(247, 168, 27, 1)";
          ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle = "rgba(0, 173, 187, 0.9)";
          ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
        }
        ctx.fill();
      });
      ctx.shadowBlur = 0;
    }

    function tick(now) {
      update(clamp(now - lastFrame, 1, 48));
      lastFrame = now;
      render(now);
      if (running) raf = requestAnimationFrame(tick);
    }

    function renderStatic() {
      particles.forEach((p) => { p.x = p.tx; p.y = p.ty; });
      render(null);
    }

    /* Drops the particle/edge overlay and paints just the flat, settled
       mark — so the element can go on to move (e.g. into the header) as a
       clean logo rather than a still-sparkling network. */
    function renderFlat() {
      if (!scene) return;
      ctx.clearRect(0, 0, w, h);
      const r = scene.baseRect;
      ctx.drawImage(scene.baseCanvas, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
    }

    function play() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame((t) => {
        start = t;
        lastFrame = t;
        raf = requestAnimationFrame(tick);
      });
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();

    return { resize, play, stop, renderStatic, renderFlat };
  }

  return { create };
})();
