import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// Schema is intentionally close to what content-network-builder.md's pipeline
// produces (title / slug / macro_context / page_type) but is NOT yet validated
// against real page-briefs/content-network output for every field — adjust once
// PageGPT/WriterGPT's actual frontmatter shape is finalized. See root README.
const pages = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    slug: z.string(), // "" for the homepage
    page_type: z.enum(["homepage", "core", "outer"]),
    macro_context: z.string().optional(),
    description: z.string().optional(),
    // Populated by scripts/sync-content.mjs — points back to the
    // Local-SEO-Toolkit source file this entry was generated from.
    sourceFile: z.string().optional(),
    syncedAt: z.string().optional(),
  }),
});

export const collections = { pages };
