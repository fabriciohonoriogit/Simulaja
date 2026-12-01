import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const APP_BUILD_VERSION = "2026-12-01-magalu-v3";

if (typeof window !== "undefined") {
  const prevVersion = localStorage.getItem("simulaja_app_version");
  if (prevVersion !== APP_BUILD_VERSION) {
    localStorage.setItem("simulaja_app_version", APP_BUILD_VERSION);
    if ("caches" in window) {
      caches.keys().then((names) => names.forEach((n) => caches.delete(n))).catch(() => {});
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          if (regs.length > 0 && prevVersion) {
            Promise.all(regs.map((r) => r.unregister())).finally(() => {
              window.location.reload();
            });
          }
        })
        .catch(() => {});
    }
  }
}

console.log("CRM: NEW BOOT LOADER LOADED", APP_BUILD_VERSION);

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(<App />);
}
