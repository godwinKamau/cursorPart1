import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { readFileSync, copyFileSync, mkdirSync } from "fs";

// Load env vars from the project root .env.local
function loadEnv() {
  try {
    const envFile = readFileSync(resolve(__dirname, "../.env.local"), "utf-8");
    const vars: Record<string, string> = {};
    for (const line of envFile.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      // Strip inline comments (e.g. "value # comment")
      const commentIdx = value.indexOf(" #");
      if (commentIdx !== -1) value = value.slice(0, commentIdx).trim();
      vars[key] = value;
    }
    return vars;
  } catch {
    return {};
  }
}

const env = loadEnv();

export default defineConfig({
  plugins: [
    react(),
    {
      name: "copy-extension-assets",
      writeBundle() {
        const outDir = resolve(__dirname, "dist");
        mkdirSync(outDir, { recursive: true });
        copyFileSync(
          resolve(__dirname, "manifest.json"),
          resolve(outDir, "manifest.json")
        );
      },
    },
  ],
  root: __dirname,
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, "popup.html"),
    },
  },
  define: {
    "import.meta.env.VITE_CONVEX_URL": JSON.stringify(
      env.VITE_CONVEX_URL || ""
    ),
    "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(
      env.VITE_CLERK_PUBLISHABLE_KEY || ""
    ),
    "import.meta.env.VITE_APP_URL": JSON.stringify(
      env.VITE_APP_URL || "http://localhost:5173"
    ),
  },
});
