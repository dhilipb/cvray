import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CVRay",
    short_name: "CVRay",
    description: "Tailor your CV to every job with AI and track your applications in one place.",
    id: "/",
    // Signed-in users land here directly (no redirect hop from "/"); middleware bounces everyone else.
    start_url: "/profiles",
    scope: "/",
    display: "standalone",
    background_color: "#060508",
    theme_color: "#060508",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
