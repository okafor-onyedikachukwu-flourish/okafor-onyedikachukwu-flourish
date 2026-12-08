import { m, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { archive, categories, projects } from "../data/profile.js";
import { EASE, SectionHead, useHydrated } from "./Motion.jsx";

const LONG_TEXT = 210; // descriptions longer than this start folded

const Arrow = ({ flip }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

function ProjectImage({ project }) {
  if (!project.image) {
    return (
      <div className="img-fallback" role="img" aria-label={project.imageAlt}>
        <span aria-hidden="true">{project.name}</span>
      </div>
    );
  }
  return (
    <img
      src={project.image.lg}
      srcSet={`${project.image.sm} 400w, ${project.image.lg} 720w`}
      sizes="(max-width: 640px) 86vw, (max-width: 1020px) 46vw, 370px"
      alt={project.imageAlt}
      width="720"
      height="540"
      loading="lazy"
      decoding="async"
    />
  );
}

function ProjectCard({ project }) {
  const [open, setOpen] = useState(false);
  const titleId = `project-${project.slug}`;
  const descId = `${titleId}-desc`;
  const long = project.description.length > LONG_TEXT;
  return (
    <article className="project" data-cat={project.category} aria-labelledby={titleId}>
      <div className="project-shot">
        <ProjectImage project={project} />
      </div>
      <div className="project-body">
        <h3 id={titleId}>{project.name}</h3>
        <p className="project-summary">{project.summary}</p>
        <p id={descId} className={`project-desc${long && !open ? " is-clamped" : ""}`}>
          {project.description}
        </p>
        {long && (
          <button type="button" className="more-btn" aria-expanded={open} aria-controls={descId} onClick={() => setOpen((o) => !o)}>
            {open ? "Show less" : "Read more"}
          </button>
        )}
        <ul className="tags" aria-label="Built with">
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <div className="project-links">
          {project.download && (
            <a href={project.download} rel="noopener">
              Download for Android<span className="visually-hidden"> ({project.name} APK)</span>
            </a>
          )}
          {project.live && (
            <a href={project.live} target="_blank" rel="noopener">
              Open live site<span className="visually-hidden"> for {project.name}</span>
            </a>
          )}
          {project.repo && (
            <a href={project.repo} target="_blank" rel="noopener">
              View code<span className="visually-hidden"> for {project.name}</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Work() {
  const [filter, setFilter] = useState("all");
  const trackRef = useRef(null);
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  const [view, setView] = useState({ first: 1, last: 1, atStart: true, atEnd: false, size: 1, offset: 0 });

  const visible = projects
    .filter((p) => filter === "all" || p.category === filter)
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const count = (id) => (id === "all" ? projects.length : projects.filter((p) => p.category === id).length);

  // Work out which cards are on screen, for the counter, buttons and progress bar.
  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track || !track.children.length) return;
    const card = track.children[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card + gap;
    const perView = Math.max(1, Math.round((track.clientWidth + gap) / step));
    const first = Math.min(track.children.length, Math.round(track.scrollLeft / step) + 1);
    const max = track.scrollWidth - track.clientWidth;
    setView({
      first,
      last: Math.min(track.children.length, first + perView - 1),
      atStart: track.scrollLeft <= 2,
      atEnd: track.scrollLeft >= max - 2,
      size: max > 0 ? track.clientWidth / track.scrollWidth : 1,
      offset: max > 0 ? track.scrollLeft / track.scrollWidth : 0
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, filter]);

  const page = (dir) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: dir * track.clientWidth * 0.98, behavior: reduce ? "auto" : "smooth" });
  };

  const choose = (id) => {
    setFilter(id);
    if (trackRef.current) trackRef.current.scrollLeft = 0;
  };

  const total = visible.length;
  const label = view.last > view.first ? `${view.first}–${view.last} of ${total}` : `${view.first} of ${total}`;

  return (
    <section className="section" id="work" aria-labelledby="work-title">
      <div className="wrap">
        <SectionHead id="work-title" title="Selected work">
          Every project here is live online or ready to download. I designed and built each one, from the first sketch to
          production.
        </SectionHead>

        <div className="work-bar">
          <div className="filters" role="group" aria-label="Filter projects">
            {categories.map((c) => (
              <button key={c.id} type="button" className="chip" aria-pressed={filter === c.id} onClick={() => choose(c.id)}>
                {c.id !== "all" && <span className="chip-dot" data-cat={c.id} aria-hidden="true" />}
                {c.label}
                <span className="chip-count">{count(c.id)}</span>
              </button>
            ))}
          </div>
          <div className="carousel-controls">
            <span className="carousel-count" aria-live="polite">
              {label}
            </span>
            <button type="button" className="icon-btn" aria-label="Previous projects" disabled={view.atStart} onClick={() => page(-1)}>
              <Arrow flip />
            </button>
            <button type="button" className="icon-btn" aria-label="Next projects" disabled={view.atEnd} onClick={() => page(1)}>
              <Arrow />
            </button>
          </div>
        </div>

        <ul
          className="track"
          ref={trackRef}
          onScroll={measure}
          tabIndex={0}
          aria-roledescription="carousel"
          aria-label="Projects. Swipe or use the arrow keys to see more."
        >
          {visible.map((p, i) => (
            <m.li
              key={`${filter}-${p.slug}`}
              initial={hydrated ? { opacity: 0, x: 24 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: EASE, delay: Math.min(i, 3) * 0.07 }}
            >
              <ProjectCard project={p} />
            </m.li>
          ))}
        </ul>
        <div className="carousel-progress" aria-hidden="true">
          <m.span
            initial={false}
            animate={{ x: `${(view.offset / Math.max(view.size, 0.0001)) * 100}%`, width: `${view.size * 100}%` }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          />
        </div>

        <div className="archive">
          <h3>Earlier sites</h3>
          <ul>
            {archive.map((a) => (
              <li key={a.href}>
                <a href={a.href} target="_blank" rel="noopener">
                  {a.name}
                </a>{" "}
                <span>{a.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
