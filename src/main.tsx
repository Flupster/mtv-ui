import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { formatVersion } from "@/config/version";
import { logger } from "@/lib/log";

logger("app").info(formatVersion(), { userAgent: navigator.userAgent });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
