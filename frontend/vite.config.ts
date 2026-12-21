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
    sourcemap: false,
    rollupOptions: {
      onwarn(warning, warn) {
        if (
          warning.code === "INVALID_ANNOTATION" &&
          warning.id?.replace(/\\/g, "/").includes("/node_modules/zod/")
        ) {
          return;
        }
        warn(warning);
      },
      output: {
        entryFileNames: "assets/[hash].js",
        chunkFileNames: "assets/[hash].js",
        assetFileNames: "assets/[hash][extname]",
        manualChunks: (id) => {
          const normalizedId = id.replace(/\\/g, "/");
          const packagePath = normalizedId.split("/node_modules/").pop();
          if (!packagePath || packagePath === normalizedId) return;

          const parts = packagePath.split("/");
          const packageName = parts[0].startsWith("@")
            ? `${parts[0]}/${parts[1]}`
            : parts[0];

          if (
            ["react", "react-dom", "react-router", "react-router-dom", "scheduler"].includes(
              packageName,
            )
          ) {
            return "vendor-react";
          }
          if (
            [
              "@base-ui/react",
              "class-variance-authority",
              "clsx",
              "lucide-react",
              "tailwind-merge",
            ].includes(packageName) ||
            packageName.startsWith("@radix-ui/")
          ) {
            return "vendor-ui";
          }
          if (
            packageName === "zod" ||
            packageName.startsWith("@supabase/") ||
            packageName.startsWith("@tanstack/")
          ) {
            return "vendor-utils";
          }
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  esbuild: {
    drop: process.env.NODE_ENV === "production" ? ["debugger"] : [],
    pure:
      process.env.NODE_ENV === "production"
        ? ["console.log", "console.debug"]
        : [],
  },
});
