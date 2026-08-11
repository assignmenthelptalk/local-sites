#!/usr/bin/env node
// Syncs written content from Local-SEO-Toolkit (read-only) into a site's
// Astro content collection. Generic across clients — pass --client, never
// hardcode a client name here. See root README.md for usage.
//
// Local-SEO-Toolkit is READ-ONLY from this script's perspective: it only
// ever fs.readFileSync()s inside <toolkitRoot>/client_data/<client>/ and
// never writes, deletes, or renames anything there.

import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = { client: null, toolkitRoot: null, dryRun: false };
  for (const raw of argv) {
    if (raw === "--dry-run") {
      args.dryRun = true;
    } else if (raw.startsWith("--client=")) {
      args.client = raw.slice("--client=".length);
    } else if (raw.startsWith("--toolkit-root=")) {
      args.toolkitRoot = raw.slice("--toolkit-root=".length);
    }
  }
  return args;
}

function fail(message) {
  console.error(`[sync-content] ERROR: ${message}`);
  process.exit(1);
}

const { client, toolkitRoot: toolkitRootArg, dryRun } = parseArgs(process.argv.slice(2));

if (!client) {
  fail(
    'Missing required --client=<name> flag. Example: pnpm sync-content -- --client=hendersonwatersoftener',
  );
}

// Default: Local-SEO-Toolkit is expected as a sibling directory of this monorepo,
// e.g. C:\Users\<you>\local-sites and C:\Users\<you>\Local-SEO-Toolkit.
// Override with --toolkit-root=<path> or LOCAL_SEO_TOOLKIT_ROOT if that's not your layout.
const toolkitRoot =
  toolkitRootArg ??
  process.env.LOCAL_SEO_TOOLKIT_ROOT ??
  path.resolve(REPO_ROOT, "..", "Local-SEO-Toolkit");

const clientDataDir = path.join(toolkitRoot, "client_data", client);
const writtenContentDir = path.join(clientDataDir, "written-content");
const pageBriefsDir = path.join(clientDataDir, "page-briefs");
const siteDir = path.join(REPO_ROOT, "sites", client);
const destPagesDir = path.join(siteDir, "src", "content", "pages");

if (!existsSync(clientDataDir)) {
  fail(`No client_data found for "${client}" at ${clientDataDir}`);
}
if (!existsSync(siteDir)) {
  fail(
    `No site found at ${siteDir}. Scaffold sites/${client}/ (with src/content/pages/) before syncing.`,
  );
}
if (!existsSync(writtenContentDir)) {
  console.warn(
    `[sync-content] No written-content/ directory yet for "${client}" (${writtenContentDir}). Nothing to sync.`,
  );
  process.exit(0);
}

mkdirSync(destPagesDir, { recursive: true });

function yamlString(value) {
  return `"${String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function extractFooterMetadata(lines) {
  // Footer lines look like: *Page type: Blog Post / Disambiguation*
  const meta = {};
  for (const line of lines) {
    const trimmed = line.trim();
    const match = /^\*([^*:]+):\s*(.+?)\*$/.exec(trimmed);
    if (match) {
      meta[match[1].trim()] = match[2].trim();
    }
  }
  return meta;
}

function parseWrittenContent(raw) {
  const lines = raw.split(/\r?\n/);

  const titleIndex = lines.findIndex((line) => /^#\s+/.test(line));
  const title = titleIndex >= 0 ? lines[titleIndex].replace(/^#\s+/, "").trim() : null;
  const bodyStart = titleIndex >= 0 ? titleIndex + 1 : 0;

  const bodyLines = lines.slice(bodyStart);

  // Strip the trailing metadata footer (word count / page type / central
  // entity / topical map section / version notes / HELD SECTION callouts).
  // This is a heuristic tied to the current WriterGPT output format — if
  // that format changes, adjust the patterns below.
  while (bodyLines.length > 0) {
    const last = bodyLines[bodyLines.length - 1].trim();
    const isBlank = last === "";
    const isDivider = last === "---";
    const isHeldSection = /^\*\*HELD SECTION/i.test(last);
    const isItalicMetaLine = /^\*[^*]+\*$/.test(last);

    if (isBlank || isDivider || isHeldSection || isItalicMetaLine) {
      bodyLines.pop();
      continue;
    }
    break;
  }

  const footerMeta = extractFooterMetadata(lines.slice(bodyStart));

  return {
    title,
    body: bodyLines.join("\n").trim(),
    pageTypeRaw: footerMeta["Page type"] ?? null,
    topicalMapSection: footerMeta["Topical Map Section"] ?? null,
  };
}

function derivePageType(slug, topicalMapSection) {
  if (slug === "") return "homepage";
  if (topicalMapSection) {
    if (/^core/i.test(topicalMapSection)) return "core";
    if (/^outer/i.test(topicalMapSection)) return "outer";
  }
  console.warn(
    `[sync-content] Could not determine page_type from Topical Map Section ("${topicalMapSection}") — defaulting to "core".`,
  );
  return "core";
}

function extractDescriptionFromBrief(briefPath) {
  if (!existsSync(briefPath)) return null;
  const raw = readFileSync(briefPath, "utf8");
  const match = /\|\s*Meta Description\s*\|\s*(.+?)\s*\(\d+\s*chars\)\s*\|/.exec(raw);
  return match ? match[1].trim() : null;
}

function slugFromFilename(filename) {
  const base = filename.replace(/-content\.md$/, "");
  return base === "homepage" ? "" : base;
}

const sourceFiles = readdirSync(writtenContentDir).filter((f) => f.endsWith("-content.md"));

if (sourceFiles.length === 0) {
  console.warn(`[sync-content] written-content/ exists but has no *-content.md files yet.`);
}

const syncedSlugs = new Set();
let created = 0;
let updated = 0;
let unchanged = 0;

for (const filename of sourceFiles) {
  const slugBase = filename.replace(/-content\.md$/, "");
  const slug = slugFromFilename(filename);
  const sourcePath = path.join(writtenContentDir, filename);
  const raw = readFileSync(sourcePath, "utf8");

  const { title, body, topicalMapSection } = parseWrittenContent(raw);

  if (!title) {
    console.warn(`[sync-content] Skipping ${filename}: no H1 title found.`);
    continue;
  }

  const pageType = derivePageType(slug, topicalMapSection);
  const briefPath = path.join(pageBriefsDir, `${slugBase}-brief.md`);
  const description = extractDescriptionFromBrief(briefPath);

  const relativeSource = path
    .relative(REPO_ROOT, sourcePath)
    .split(path.sep)
    .join("/");

  const frontmatterLines = [
    "---",
    `title: ${yamlString(title)}`,
    `slug: ${yamlString(slug)}`,
    `page_type: ${yamlString(pageType)}`,
  ];
  if (topicalMapSection) frontmatterLines.push(`macro_context: ${yamlString(topicalMapSection)}`);
  if (description) frontmatterLines.push(`description: ${yamlString(description)}`);
  frontmatterLines.push(`sourceFile: ${yamlString(relativeSource)}`);
  frontmatterLines.push(`syncedAt: ${yamlString(new Date().toISOString())}`);
  frontmatterLines.push("---", "");

  const outputContent = frontmatterLines.join("\n") + body + "\n";
  const destFilename = slug === "" ? "homepage.md" : `${slug}.md`;
  const destPath = path.join(destPagesDir, destFilename);

  syncedSlugs.add(destFilename);

  const existingContent = existsSync(destPath) ? readFileSync(destPath, "utf8") : null;

  if (existingContent === outputContent) {
    unchanged++;
    continue;
  }

  if (dryRun) {
    console.log(`[sync-content] (dry-run) would ${existingContent === null ? "create" : "update"} ${destFilename}`);
  } else {
    writeFileSync(destPath, outputContent, "utf8");
  }

  if (existingContent === null) {
    created++;
  } else {
    updated++;
  }
}

// Warn (never delete) about destination files with no matching source this run.
const existingDestFiles = existsSync(destPagesDir)
  ? readdirSync(destPagesDir).filter((f) => f.endsWith(".md"))
  : [];
const orphaned = existingDestFiles.filter((f) => !syncedSlugs.has(f));

if (orphaned.length > 0) {
  console.warn(
    `[sync-content] WARNING: ${orphaned.length} file(s) in src/content/pages/ have no matching source in written-content/ and were left untouched:`,
  );
  for (const f of orphaned) console.warn(`  - ${f}`);
}

console.log(
  `[sync-content] client="${client}" ${dryRun ? "(dry-run) " : ""}created=${created} updated=${updated} unchanged=${unchanged} total-sources=${sourceFiles.length}`,
);
