import { person, projects } from "../data/profile.js";
import { DimLine, Reveal } from "./Motion.jsx";

export default function About() {
  const tryable = projects.filter((p) => p.live || p.download).length;
  const profiles = person.links.filter((l) => l.label !== "Previous portfolio");
  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <div className="wrap about">
        <Reveal className="about-text">
          <h2 id="about-title">About Flourish</h2>
          <DimLine />
          <p className="aka">{person.aka}</p>
          {person.bio.map((para) => (
            <p key={para.slice(0, 24)}>{para}</p>
          ))}
          <div className="about-links">
            <a className="btn btn-primary" href={person.github} target="_blank" rel="me noopener">
              Follow me on GitHub
            </a>
            <a className="btn btn-ghost" href="#machine">
              Ask my AI a question
            </a>
          </div>
        </Reveal>

        <Reveal as="dl" className="facts" delay={0.1}>
          <div>
            <dt>Based in</dt>
            <dd>{person.location.text}</dd>
          </div>
          <div>
            <dt>Works on</dt>
            <dd>Design, front end, back end and AI</dd>
          </div>
          <div>
            <dt>Projects you can try</dt>
            <dd>{tryable}</dd>
          </div>
          <div>
            <dt>Find me on</dt>
            <dd>
              {profiles.map((l, i) => (
                <span key={l.href}>
                  {i > 0 && ", "}
                  <a href={l.href} target="_blank" rel="me noopener">
                    {l.label}
                  </a>
                </span>
              ))}
            </dd>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
