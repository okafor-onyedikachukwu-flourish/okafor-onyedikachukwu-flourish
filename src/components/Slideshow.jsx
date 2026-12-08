import { m, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const INTERVAL = 6000;

const PauseIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="4" y="3" width="2.5" height="10" fill="currentColor" />
    <rect x="9.5" y="3" width="2.5" height="10" fill="currentColor" />
  </svg>
);
const PlayIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M5 3l8 5-8 5z" fill="currentColor" />
  </svg>
);

// Portrait slideshow: slow crossfade with a gentle zoom. Every slide stays in
// the HTML (only the first loads eagerly), so search engines see both photos.
export default function Slideshow({ slides, caption }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false); // pointer or keyboard focus is on it

  useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  useEffect(() => {
    if (!playing || held || slides.length < 2) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearTimeout(t);
  }, [index, playing, held, slides.length]);

  return (
    <figure
      className="slideshow"
      aria-roledescription="slideshow"
      aria-label={`Portraits of ${caption}`}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="slides">
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <m.div
              key={s.base}
              className="slide"
              aria-hidden={!active}
              initial={false}
              animate={{ opacity: active ? 1 : 0 }}
              transition={{ duration: 1.2, ease: "easeInOut" }}
            >
              <m.picture
                style={{ display: "block", height: "100%" }}
                initial={false}
                animate={{ scale: active ? 1.06 : 1 }}
                transition={active ? { duration: INTERVAL / 1000 + 1.2, ease: "linear" } : { duration: 0, delay: 1.3 }}
              >
                <source
                  type="image/webp"
                  srcSet={`${s.base}-480.webp 480w, ${s.base}-840.webp 840w`}
                  sizes="(max-width: 860px) 90vw, 420px"
                />
                <img
                  src={`${s.base}.jpg`}
                  alt={s.alt}
                  width={s.width}
                  height={s.height}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchpriority={i === 0 ? "high" : undefined}
                  decoding="async"
                />
              </m.picture>
            </m.div>
          );
        })}
      </div>
      <div className="slideshow-bar">
        <figcaption className="slideshow-caption">{caption}</figcaption>
        <div className="dots">
          {slides.map((s, i) => (
            <button
              key={s.base}
              type="button"
              className="dot"
              aria-label={`Show portrait ${i + 1} of ${slides.length}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
      </div>
    </figure>
  );
}
