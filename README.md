# local-sites

A pnpm-workspace monorepo for deployable, local-targeted lead-gen/service
Astro sites, built on one shared theme package. Each site is a small, static
Astro app; all of them share the same layout, components, and schema.org
markup from `packages/theme`.

Content isn't written here. Each site's copy comes from a sibling repo,
[`Local-SEO-Toolkit`](../Local-SEO-Toolkit), which runs the Holistic
SEO / topical-map pipeline (topical map → entity map → content network →
page briefs → written content) for a given client. This repo's `sync-content`
script pulls that written content in — it never writes back.

## Repo structure

```
local-sites/
├── package.json                 # workspace root: sync-content / build / dev scripts
├── pnpm-workspace.yaml
├── scripts/
│   └── sync-content.mjs         # pulls written-content from Local-SEO-Toolkit into a site
├── packages/
│   └── theme/                   # @local-sites/theme — shared Astro component library
│       └── src/
│           ├── layouts/
│           │   └── BaseLayout.astro
│           └── components/
│               ├── Header.astro
│               ├── Footer.astro
│               ├── Hero.astro
│               ├── QuoteForm.astro
│               ├── LocalBusinessSchema.astro
│               ├── ServiceAreaList.astro
│               ├── ReviewsWidget.astro
│               └── AffiliateRecommendation.astro
└── sites/
    └── hendersonwatersoftener/   # one deployable Astro site per client
        ├── astro.config.mjs
        ├── src/
        │   ├── content.config.ts    # `pages` collection schema
        │   ├── content/pages/*.md   # synced from Local-SEO-Toolkit (generated, do not hand-edit)
        │   ├── lib/
        │   │   ├── business.ts      # site-specific business/schema.org data
        │   │   └── nav.ts           # derives header/footer nav links from the content collection
        │   └── pages/
        │       ├── index.astro      # homepage (Hero + QuoteForm)
        │       ├── [slug].astro     # every other page in the content collection
        │       └── 404.astro
        └── public/
            ├── favicon.svg
            └── robots.txt
```

## Requirements

- Node.js ≥ 18.17.1
- pnpm 9.15.0 — this repo pins its version via `packageManager` in
  `package.json`. Run everything through Corepack so you get that exact
  version:

  ```bash
  corepack pnpm install
  ```

  (If plain `pnpm` isn't on your `PATH`, `corepack pnpm ...` works everywhere
  Node is installed, since Corepack ships with Node itself.)

## Getting started

```bash
corepack pnpm install
corepack pnpm dev          # runs the hendersonwatersoftener site on http://localhost:4321
corepack pnpm build        # builds every site under sites/*
```

Per-site commands (each site is its own workspace package):

```bash
corepack pnpm --filter hendersonwatersoftener dev
corepack pnpm --filter hendersonwatersoftener build
corepack pnpm --filter hendersonwatersoftener preview
```

## Syncing content from Local-SEO-Toolkit

`scripts/sync-content.mjs` reads `<toolkit>/client_data/<client>/written-content/*.md`
and writes matching entries into `sites/<client>/src/content/pages/`, adding
frontmatter (`title`, `slug`, `page_type`, `description`, `sourceFile`,
`syncedAt`). It's additive/idempotent — unchanged files are left alone,
changed files are overwritten, and files with no matching source are reported
as orphaned but never deleted.

```bash
# Default: expects ../Local-SEO-Toolkit as a sibling directory of this repo
corepack pnpm sync-content -- --client=hendersonwatersoftener

# Preview without writing
corepack pnpm sync-content -- --client=hendersonwatersoftener --dry-run

# Override the toolkit location
corepack pnpm sync-content -- --client=hendersonwatersoftener --toolkit-root=/path/to/Local-SEO-Toolkit
# or: LOCAL_SEO_TOOLKIT_ROOT=/path/to/Local-SEO-Toolkit corepack pnpm sync-content -- --client=hendersonwatersoftener
```

`Local-SEO-Toolkit` is treated as read-only from this repo's side — the sync
script only ever reads from `<toolkit>/client_data/<client>/`.

## The theme package (`@local-sites/theme`)

Every site imports from `@local-sites/theme` rather than defining its own
layout/components. Current exports:

| Export | Purpose |
|---|---|
| `BaseLayout` | `<html>`/`<head>` shell — SEO meta tags, canonical URL, favicon, Open Graph tags, `LocalBusinessSchema` JSON-LD, and named `header`/`footer` slots. |
| `Header` | Brand link, primary nav, phone number, CTA button. |
| `Footer` | Business info, service-area text, a "Pages" link list and a "Guides" link list, copyright line. |
| `Hero` | Homepage banner: headline, subheading, CTA. |
| `QuoteForm` | Lead-capture form (name/phone/email/address/notes). Takes a `submitEndpoint` prop. |
| `LocalBusinessSchema` | Renders a `LocalBusiness` JSON-LD `<script>` block. Used internally by `BaseLayout`. |
| `ServiceAreaList` | "Communities we serve" section with a primary area + chip list. |
| `ReviewsWidget` | Customer review list. Not yet used by any site — no real review data exists yet. |
| `AffiliateRecommendation` | Embedded affiliate-partner recommendation block, for the "expert guidance inside educational content" pattern described in a client's `business_profile.json`. Not yet used by any site. |

Components are consumed straight from source (`exports` in
`packages/theme/package.json` points at `.astro`/`.ts` files directly) — no
build step for the theme package itself.

## Adding a new site

1. `mkdir sites/<client>` and scaffold `package.json`, `astro.config.mjs`,
   `tsconfig.json`, and `src/content.config.ts` — copy from
   `sites/hendersonwatersoftener` and adjust the client name.
2. Add `"@local-sites/theme": "workspace:*"` and `"astro": "^7.0.0"` as
   dependencies, then run `corepack pnpm install` from the repo root.
3. Run `sync-content` for that client (see above) to populate
   `src/content/pages/`.
4. Add `src/lib/business.ts` (real or explicitly-placeholder business/schema
   data — never invent real address/phone/hours) and `src/lib/nav.ts`
   (copy `hendersonwatersoftener`'s; it's generic).
5. Add `src/pages/index.astro`, `src/pages/[slug].astro`, and
   `src/pages/404.astro` — copy from `hendersonwatersoftener` as a starting
   point.
6. Add `public/favicon.svg` and `public/robots.txt`.

## Current sites

### `sites/hendersonwatersoftener`

Local water-softener/water-treatment service site for Henderson, NV (and
Green Valley, Anthem, Boulder City, and North Las Vegas). 12 pages built:
1 homepage + 11 content pages synced from `Local-SEO-Toolkit`, all with
working header/footer navigation, `sitemap-index.xml`, `robots.txt`, a
favicon, and per-page canonical URLs.

**Known gaps, not yet resolved:**

- `src/lib/business.ts` still holds explicit placeholders
  (`[BUSINESS NAME PLACEHOLDER]`, `[PHONE PLACEHOLDER]`) and the `QuoteForm`'s
  `submitEndpoint` is a placeholder too — the client's `business_profile.json`
  has no real name/phone/pricing/review data yet (`"pricing": "TBD"`,
  `"review_count": "TBD"`).
- Several written-content pages still contain literal `[FORM: ...]` and
  `[Internal link: ... → ...]` bracket markers in their body text. These are
  intentional placeholders meant to be resolved by
  `Local-SEO-Toolkit/workflows/linking-gpt-workflow.md` — the pipeline's
  documented final step, not yet run. Some linked target pages (e.g. "Cost of
  Water Softener Installation") don't exist as written content yet either.
- No commits existed in this repo until this one.
