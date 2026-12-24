// SPDX-License-Identifier: Apache-2.0
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { LazyMotion } from "motion/react";
import { App } from "./app/App";
import { ErrorBoundary } from "./app/ErrorBoundary";
import "./design/fonts.css";
import "./design/tokens.css";

// LazyMotion strict: only `m` components, animation features in an async chunk.
// MotionConfig lives in App with a System/Reduced/Full setting; default System.
const loadFeatures = () => import("motion/react").then((mod) => mod.domAnimation);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LazyMotion features={loadFeatures} strict>
      <ErrorBoundary><App /></ErrorBoundary>
    </LazyMotion>
  </StrictMode>,
);
