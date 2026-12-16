import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Für das Docker-Image (siehe Dockerfile)
  output: "standalone",
  // Native Module nicht bündeln
  serverExternalPackages: ["better-sqlite3", "sharp", "@prisma/adapter-better-sqlite3"],
  experimental: {
    // Fotos vom Handy sind oft 3–8 MB, Skript-PDFs bis 20 MB
    serverActions: { bodySizeLimit: "25mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
