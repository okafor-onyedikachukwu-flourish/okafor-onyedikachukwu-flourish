import { m } from "framer-motion";
import { useEffect, useState } from "react";

export const EASE = [0.22, 1, 0.36, 1];

// Content fades up once as it scrolls into view. The prerendered HTML starts
// hidden, so index.html has a <noscript> rule that shows `.reveal` without JS.
export function Reveal({ as = "div", className = "", delay = 0, children, ...rest }) {
  const Tag = m[as];
  return (
    <Tag
      className={`reveal ${className}`.trim()}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

// Drafting dimension line that draws itself from left to right.
export function DimLine({ className = "" }) {
  return (
    <m.span
      className={`dim reveal ${className}`.trim()}
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: EASE, delay: 0.2 }}
    />
  );
}

export function SectionHead({ id, title, children }) {
  return (
    <Reveal className="section-head">
      <h2 id={id}>{title}</h2>
      <DimLine />
      {children && <p>{children}</p>}
    </Reveal>
  );
}

// False during the prerender and the first browser render, true after.
// Lets entrance animations run on later changes without hiding prerendered content.
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
