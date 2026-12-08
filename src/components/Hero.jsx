import { person } from "../data/profile.js";
import Slideshow from "./Slideshow.jsx";

export default function Hero() {
  const { hero, about } = person.portraits;
  return (
    <section className="hero wrap" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title" className="hero-name">
          {[person.familyName, person.additionalName, person.givenName].map((part, i) => (
            <span className="line" key={part}>
              <span className="line-inner">
                {part}
                {i < 2 ? " " : ""}
              </span>
            </span>
          ))}
        </h1>
        <span className="dim hero-dim" aria-hidden="true" />
        <p className="hero-roles">{person.headline}</p>
        <p className="hero-intro">{person.intro}</p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="#work">
            See my work
          </a>
          <a className="btn btn-ghost" href="#machine">
            Ask my AI
          </a>
        </div>
      </div>

      <Slideshow slides={[hero, about]} caption={person.fullName} />
    </section>
  );
}
