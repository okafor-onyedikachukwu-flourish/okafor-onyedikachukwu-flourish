import { stack } from "../data/profile.js";
import { Reveal, SectionHead } from "./Motion.jsx";

function Item({ item, hidden }) {
  return (
    <li className="stack-item" aria-hidden={hidden || undefined}>
      <img src={item.icon} alt="" width="24" height="24" loading="lazy" decoding="async" className={item.invert ? "invert" : undefined} />
      <span>{item.name}</span>
    </li>
  );
}

// One slow strip of every tool. The list is drawn twice back to back so the loop
// is seamless; screen readers only hear the first copy.
export default function Stack() {
  const tools = stack.flatMap((g) => g.items);
  return (
    <section className="section" id="stack" aria-labelledby="stack-title">
      <div className="wrap">
        <SectionHead id="stack-title" title="Tools I build with">
          One person, the whole product: interface, server, AI and brand.
        </SectionHead>
      </div>
      <Reveal className="marquee">
        <div className="marquee-track" style={{ "--marquee-time": `${tools.length * 3.5}s` }}>
          <ul className="stack-list" aria-label="Tools">
            {tools.map((item) => (
              <Item item={item} key={item.name} />
            ))}
          </ul>
          <ul className="stack-list" aria-hidden="true">
            {tools.map((item) => (
              <Item item={item} key={item.name} hidden />
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
