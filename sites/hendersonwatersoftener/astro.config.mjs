import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Placeholder production URL — update once the domain is live/pointed.
export default defineConfig({
  site: "https://hendersonwatersoftener.com",
  integrations: [sitemap()],
});
