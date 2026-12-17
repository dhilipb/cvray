import { GeminiWebpackPlugin } from "./scripts/gemini-webpack-plugin.mjs";

const isDev = process.env.NODE_ENV === "development";

// 'unsafe-inline' scripts: Next.js inline bootstrap without nonces; styles: MUI/emotion.
// blob:/fonts.gstatic.com: @react-pdf renders into a blob: iframe and fetches fonts client-side.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' ws: wss: https://fonts.gstatic.com",
  "frame-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'self' blob:",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(!isDev
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  experimental: { optimizePackageImports: ["@mui/material", "@mui/icons-material"] },
  transpilePackages: ["@react-pdf/renderer"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Per-user JSON: never let a CDN/proxy or the browser cache store it
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      // SSE stream must never be cached or transformed/buffered by proxies
      {
        source: "/api/events",
        headers: [{ key: "Cache-Control", value: "private, no-cache, no-store, no-transform" }],
      },
      // sw.js must revalidate on every load so updates ship; the rest of /public gets a day of caching.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  webpack: (config, { dev, isServer }) => {
    if (dev && !isServer && process.env.ENABLE_GEMINI_PLUGIN === "1") {
      config.plugins.push(new GeminiWebpackPlugin());
    }
    return config;
  },
};

export default nextConfig;
