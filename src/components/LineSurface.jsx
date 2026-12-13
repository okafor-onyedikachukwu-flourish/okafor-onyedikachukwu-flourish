import { useEffect, useRef } from "react";

// A sheet drawn from 120 thin lines in 3D. Dragging turns it and reshapes it;
// shading comes from how much light each part of the sheet catches.
// Plain canvas, no libraries, and it sleeps when off screen.

const ROWS = 120; // lines
const COLS = 64; // points along each line
const LEVELS = 10; // shades, batched so each frame is a handful of strokes
const HUES = 12; // colour steps across the sheet
const PITCH_MIN = 0.12;
const PITCH_MAX = 1.35;

const hexToRgb = (hex) => {
  const h = hex.trim().replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return Number.isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export default function LineSurface() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const N = ROWS * COLS;
    const hgt = new Float32Array(N);
    const px = new Float32Array(N);
    const py = new Float32Array(N);
    const lit = new Float32Array(N);

    const view = { yaw: -0.42, pitch: 0.62, vYaw: 0, vPitch: 0, morph: 0, vMorph: 0, t: 0, fit: 1, bx: 0, by: 0, fitted: false };
    let stops = [
      [118, 86, 232],
      [42, 104, 220],
      [220, 82, 54]
    ];
    let inkMode = true; // dark lines on a light page; light lines on a dark page
    let w = 0;
    let h = 0;
    let dpr = 1;
    let running = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let drag = null;

    const readColours = () => {
      const cs = getComputedStyle(document.documentElement);
      // The portfolio's own colours: purple (AI), blue (full-stack), coral (design).
      stops = ["--violet", "--blue", "--coral"].map((v) => hexToRgb(cs.getPropertyValue(v) || "#000"));
      const bg = hexToRgb(cs.getPropertyValue("--bg") || "#fff");
      inkMode = bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114 > 140;
    };

    const resize = () => {
      view.fitted = false;
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Height of the sheet at (u, v), both from -1 to 1. A few slow waves plus a
    // twist; dragging advances `morph`, which moves the waves and reshapes it.
    const height = (u, v, ph) =>
      0.3 * Math.sin(1.7 * u + 0.8 * v + ph[0]) +
      0.17 * Math.sin(2.4 * v - 1.2 * u + ph[1]) +
      0.13 * Math.sin(3.2 * u * v + ph[2]) +
      0.09 * Math.cos(2.8 * u + 1.4 * v + ph[3]) +
      0.16 * u * u * v;

    const L = (() => {
      const l = [-0.65, 0.5, 0.55];
      const m = Math.hypot(...l);
      return l.map((x) => x / m);
    })();

    const frame = () => {
      const { yaw, pitch, morph, t } = view;
      const ph = [0.4 + t * 0.21 + morph * 1.1, 1.9 - t * 0.17 + morph * 0.7, 2.6 + t * 0.13 - morph * 0.9, 0.8 + t * 0.11 + morph * 0.5];
      const SX = 1.35;
      const SZ = 0.9;

      for (let r = 0; r < ROWS; r++) {
        const v = (r / (ROWS - 1)) * 2 - 1;
        for (let c = 0; c < COLS; c++) {
          const u = (c / (COLS - 1)) * 2 - 1;
          hgt[r * COLS + c] = height(u, v, ph);
        }
      }

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const f = Math.min(w * 0.8, h * 1.3);
      const cam = 3.4;
      const du = (2 / (COLS - 1)) * SX;
      const dv = (2 / (ROWS - 1)) * SZ;

      for (let r = 0; r < ROWS; r++) {
        const z = ((r / (ROWS - 1)) * 2 - 1) * SZ;
        for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c;
          const x = ((c / (COLS - 1)) * 2 - 1) * SX;
          const y = hgt[i];
          // Surface normal from neighbouring heights, then how much light it catches.
          const hx = (hgt[r * COLS + Math.min(c + 1, COLS - 1)] - hgt[r * COLS + Math.max(c - 1, 0)]) / (2 * du);
          const hz = (hgt[Math.min(r + 1, ROWS - 1) * COLS + c] - hgt[Math.max(r - 1, 0) * COLS + c]) / (2 * dv);
          const nm = Math.hypot(hx, 1, hz);
          lit[i] = Math.max(0, (-hx * L[0] + L[1] - hz * L[2]) / nm);
          // Turn (yaw), tilt (pitch), then perspective.
          const x1 = x * cy - z * sy;
          const z1 = x * sy + z * cy;
          const y2 = y * cp - z1 * sp;
          const z2 = y * sp + z1 * cp;
          const s = f / (cam + z2) * 1.05;
          px[i] = w / 2 + x1 * s;
          py[i] = h * 0.5 - y2 * s;
        }
      }

      // Keep the whole sheet in view: scale and centre it to its own outline,
      // easing toward the new fit so it doesn't jump while it turns.
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        if (px[i] < minX) minX = px[i];
        if (px[i] > maxX) maxX = px[i];
        if (py[i] < minY) minY = py[i];
        if (py[i] > maxY) maxY = py[i];
      }
      const target = Math.min(1, (w * 0.9) / (maxX - minX || 1), (h * 0.84) / (maxY - minY || 1));
      const tx = (minX + maxX) / 2;
      const ty = (minY + maxY) / 2;
      const ease = view.fitted ? 0.12 : 1;
      view.fit += (target - view.fit) * ease;
      view.bx += (tx - view.bx) * ease;
      view.by += (ty - view.by) * ease;
      view.fitted = true;
      for (let i = 0; i < N; i++) {
        px[i] = w / 2 + (px[i] - view.bx) * view.fit;
        py[i] = h / 2 + (py[i] - view.by) * view.fit;
      }

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 0.8;
      const paths = Array.from({ length: LEVELS * HUES }, () => new Path2D());
      for (let r = 0; r < ROWS; r++) {
        const hue = Math.min(HUES - 1, Math.floor((r / ROWS) * HUES)) * LEVELS;
        for (let c = 0; c < COLS - 1; c++) {
          const i = r * COLS + c;
          const b = (lit[i] + lit[i + 1]) / 2;
          const raw = inkMode ? 1 - b : b; // ink darkens in shadow; chalk brightens in light
          const shade = Math.min(1, Math.max(0, (raw - 0.05) * 1.4));
          const level = Math.min(LEVELS - 1, Math.floor(shade * LEVELS));
          const p = paths[hue + level];
          p.moveTo(px[i], py[i]);
          p.lineTo(px[i + 1], py[i + 1]);
        }
      }
      for (let hIdx = 0; hIdx < HUES; hIdx++) {
        // Blend purple -> blue -> coral from one edge of the sheet to the other.
        const t = hIdx / (HUES - 1);
        const [a, b] = t < 0.5 ? [stops[0], stops[1]] : [stops[1], stops[2]];
        const m = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        const cr = Math.round(a[0] + (b[0] - a[0]) * m);
        const cg = Math.round(a[1] + (b[1] - a[1]) * m);
        const cb = Math.round(a[2] + (b[2] - a[2]) * m);
        for (let k = 0; k < LEVELS; k++) {
          const alpha = 0.3 + 0.7 * ((k + 0.5) / LEVELS);
          ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
          ctx.stroke(paths[hIdx * LEVELS + k]);
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!reduce) view.t += dt * 0.6;
      if (!drag) {
        // Let a flick keep turning for a moment, then settle.
        view.yaw += view.vYaw;
        view.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, view.pitch + view.vPitch));
        view.morph += view.vMorph;
        view.vYaw *= 0.93;
        view.vPitch *= 0.9;
        view.vMorph *= 0.94;
      }
      frame();
      const moving = drag || Math.abs(view.vYaw) + Math.abs(view.vPitch) + Math.abs(view.vMorph) > 0.0004;
      if (running && (!reduce || moving)) raf = requestAnimationFrame(tick);
      else raf = 0;
    };

    const start = () => {
      running = visible && !document.hidden;
      if (running && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Pointer: horizontal drag turns and reshapes; vertical drag tilts.
    const onDown = (e) => {
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      canvas.setPointerCapture(e.pointerId);
      view.vYaw = view.vPitch = view.vMorph = 0;
      start();
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      view.vYaw = dx * 0.006;
      view.vPitch = dy * 0.004;
      view.vMorph = (Math.abs(dx) + Math.abs(dy)) * 0.0035 * Math.sign(dx || dy);
      view.yaw += view.vYaw;
      view.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, view.pitch + view.vPitch));
      view.morph += view.vMorph;
    };
    const onUp = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };
    const onKey = (e) => {
      const step = { ArrowLeft: [-0.12, 0, -0.18], ArrowRight: [0.12, 0, 0.18], ArrowUp: [0, -0.08, 0.1], ArrowDown: [0, 0.08, -0.1] }[e.key];
      if (!step) return;
      e.preventDefault();
      view.vYaw = step[0] * 0.25;
      view.vPitch = step[1] * 0.25;
      view.vMorph = step[2] * 0.25;
      start();
    };

    readColours();
    resize();
    frame();

    const ro = new ResizeObserver(() => {
      resize();
      frame();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const mo = new MutationObserver(() => {
      readColours();
      frame();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <section className="surface-band" aria-label="Interactive line drawing">
      <canvas
        ref={canvasRef}
        className="surface-canvas"
        tabIndex={0}
        role="img"
        aria-label="A sheet drawn from thin lines. Drag it, or use the arrow keys, to turn and reshape it."
      />
      <p className="surface-caption wrap">Drag to reshape</p>
    </section>
  );
}
