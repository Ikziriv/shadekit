import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "site",
    compatibilityDate: "2026-11-01",
    domains: ["shade.ikziriv.com"],
  },
});
