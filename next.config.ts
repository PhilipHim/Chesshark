import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/lernen/eroeffnung/:slug", destination: "/learn/opening/:slug", permanent: true },
      { source: "/lernen/lektion/:slug", destination: "/learn/lesson/:slug", permanent: true },
      { source: "/lernen", destination: "/learn", permanent: true },
      { source: "/brett", destination: "/play", permanent: true },
      { source: "/einstellungen", destination: "/profile", permanent: true },
      { source: "/partie", destination: "/game", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/engine/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ];
  },
};

export default nextConfig;
