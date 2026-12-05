import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  define: {
    __BUILD_COMMIT__: JSON.stringify(
      process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT ?? "",
    ),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __BUILD_ENV__: JSON.stringify(
      process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "development",
    ),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  server: {
    port: 3000,
    strictPort: true,
  },
  preview: {
    port: 3000,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Split heavy vendor libraries into separate chunks
          if (id.includes("node_modules")) {
            if (
              id.includes("react") ||
              id.includes("react-dom") ||
              id.includes("react-router")
            ) {
              return "vendor-react";
            }
            if (
              id.includes("lucide-react") ||
              id.includes("@radix-ui") ||
              id.includes("clsx") ||
              id.includes("tailwind-merge")
            ) {
              return "vendor-ui";
            }
            if (
              id.includes("zod") ||
              id.includes("@supabase") ||
              id.includes("@tanstack")
            ) {
              return "vendor-utils";
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});
