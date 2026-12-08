import { AnimatePresence, m } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export const THEMES = [
  { id: "white", label: "White", color: "#ffffff" },
  { id: "black", label: "Black", color: "#000000" },
  { id: "forest", label: "Forest green", color: "#0e2621" },
  { id: "midnight", label: "Midnight blue", color: "#0f1b2e" },
  { id: "wine", label: "Deep wine", color: "#2a1219" }
];
const KEY = "theme";

function apply(id) {
  const root = document.documentElement;
  THEMES.forEach((t) => root.classList.remove(`theme-${t.id}`));
  if (id !== "white") root.classList.add(`theme-${id}`);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEMES.find((t) => t.id === id).color);
}

// A small menu in the header. The choice is saved in this browser only;
// index.html applies it before the page paints, so there's no flash.
export default function ThemeSwitch() {
  const [theme, setTheme] = useState("white");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    const saved = THEMES.find((t) => document.documentElement.classList.contains(`theme-${t.id}`));
    if (saved) setTheme(saved.id);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (id) => {
    const root = document.documentElement;
    root.classList.add("theme-fade");
    apply(id);
    setTheme(id);
    setOpen(false);
    btnRef.current?.focus();
    window.setTimeout(() => root.classList.remove("theme-fade"), 500);
    try {
      if (id === "white") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, id);
    } catch {
      /* storage can be blocked; the theme still applies for this visit */
    }
  };

  const current = THEMES.find((t) => t.id === theme);
  return (
    <div className="theme-switch" ref={wrapRef}>
      <button
        ref={btnRef}
        type="button"
        className="theme-btn"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Colour theme: ${current.label}. Change theme`}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <m.ul
            className="theme-menu"
            role="radiogroup"
            aria-label="Colour theme"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{ transformOrigin: "top right" }}
          >
            {THEMES.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={t.id === theme}
                  className="theme-option"
                  onClick={() => choose(t.id)}
                >
                  <span className="swatch" data-theme={t.id} aria-hidden="true" />
                  {t.label}
                </button>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
