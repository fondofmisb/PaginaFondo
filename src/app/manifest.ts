import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fondo Monetario de Inversiones Sánchez Barón",
    short_name: "FMISB",
    start_url: "/inicio",
    display: "standalone",
    background_color: "#F3F5F4",
    theme_color: "#0F6B57",
    lang: "es-CO",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
