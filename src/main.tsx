import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LazyMotion, MotionConfig } from "motion/react";
import { App } from "./app/App";
import { ErrorBoundary } from "./app/ErrorBoundary";
import "./design/fonts.css";
import "./design/tokens.css";

// LazyMotion strict: only `m` components, animation features in an async chunk.
// reducedMotion="user" is mandatory — Motion's default is "never".
const loadFeatures = () => import("motion/react").then((mod) => mod.domAnimation);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <ErrorBoundary><App /></ErrorBoundary>
      </MotionConfig>
    </LazyMotion>
  </StrictMode>,
);
