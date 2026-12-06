import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import vike from "vike/plugin";
import { defineConfig } from "vite";

import { buildInfoPlugin } from "./tools/buildInfoPlugin";

// https://vitejs.dev/config/
export default defineConfig({
  clearScreen: false,
  plugins: [
    react(),
    vike({ prerender: true }),
    // Need to have HTTPS to use the Geolocation API.
    basicSsl({
      name: "test",
      domains: ["192.168.0.227"],
      certDir: ".devServer/cert",
    }),
    buildInfoPlugin(),
  ],
  base: "/first-person-satellite-view/",

  build: {
    // This code is open-source, so we might as well expose sourcemaps.
    sourcemap: true,
  },

  worker: {
    // satellite.js v7 is not compatible with iife workers.
    format: "es",
  },

  server: {
    host: "0.0.0.0",
  },
});
