import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only the Docker image (which sets NEXT_OUTPUT=standalone) emits a
  // self-contained server bundle. `next start` does not accept standalone.
  ...(process.env.NEXT_OUTPUT === "standalone"
    ? { output: "standalone" as const }
    : {}),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(process.cwd(), "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
