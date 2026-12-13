import { Analytics } from "@vercel/analytics/react";
import { LazyMotion, MotionConfig } from "framer-motion";
import Nav from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import LineSurface from "./components/LineSurface.jsx";
import Work from "./components/Work.jsx";
import Machine from "./components/Machine.jsx";
import Stack from "./components/Stack.jsx";
import About from "./components/About.jsx";
import Footer from "./components/Footer.jsx";

// Framer Motion runs through LazyMotion: the animation engine loads after the
// page appears, and every animation follows the visitor's "reduce motion" setting.
const loadMotion = () => import("./lib/motionFeatures.js").then((mod) => mod.default);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotion} strict>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Nav />
        <main id="main">
          <Hero />
          <LineSurface />
          <Work />
          <Machine />
          <Stack />
          <About />
        </main>
        <Footer />
        <Analytics />
      </LazyMotion>
    </MotionConfig>
  );
}
