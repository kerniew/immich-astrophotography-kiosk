import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/immich": {
        target: "http://192.168.2.144:2283",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/immich/, ""),
      },
    },
  },
});