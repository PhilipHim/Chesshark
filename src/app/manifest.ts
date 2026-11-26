import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chesshark",
    short_name: "Chesshark",
    description: "Analyse your chess games, solve puzzles, learn openings",
    start_url: "/",
    display: "standalone",
    background_color: "#03203d",
    theme_color: "#03203d",
    lang: "en",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
