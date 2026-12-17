"use client";

import { useEffect } from "react";

/* --------- Service Worker Registration --------- */

export const ServiceWorker = () => {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      return;
    }

    // In development, unregister any prod worker and drop its caches so dev assets stay fresh.
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (let i = 0; i < regs.length; i += 1) {
          regs[i].unregister().catch(() => {});
        }
      })
      .catch(() => {});

    if ("caches" in window) {
      window.caches
        .keys()
        .then((keys) => {
          for (let i = 0; i < keys.length; i += 1) {
            window.caches.delete(keys[i]).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, []);

  return null;
};
