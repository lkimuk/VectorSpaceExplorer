import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        combinations: "index.html",
        span: "span.html",
        transform: "transform.html",
        spaces: "spaces.html",
        eigen: "eigen.html",
        svd: "svd.html",
      },
    },
  },
});
