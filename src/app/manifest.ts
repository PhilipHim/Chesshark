import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Chesser",
    short_name: "Chesser",
    description: "Schachpartien analysieren, Puzzles und Eröffnungen",
    start_url: "/",
    display: "standalone",
    background_color: "#03203d",
    theme_color: "#03203d",
    lang: "de",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
