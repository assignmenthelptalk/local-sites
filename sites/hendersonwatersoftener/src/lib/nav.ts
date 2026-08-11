import { getCollection, type CollectionEntry } from "astro:content";

export interface NavLink {
  label: string;
  href: string;
}

function toLink(entry: CollectionEntry<"pages">): NavLink {
  return { label: entry.data.title, href: `/${entry.data.slug}/` };
}

function byLabel(a: NavLink, b: NavLink) {
  return a.label.localeCompare(b.label);
}

// "free-water-assessment" is excluded from primaryLinks because it's already
// surfaced as the header/hero CTA button on every page.
export async function getNavLinks() {
  const pages = await getCollection("pages");

  const primaryLinks = pages
    .filter((p) => p.data.page_type === "core" && p.data.slug !== "free-water-assessment")
    .map(toLink)
    .sort(byLabel);

  const guideLinks = pages
    .filter((p) => p.data.page_type === "outer")
    .map(toLink)
    .sort(byLabel);

  return { primaryLinks, guideLinks };
}
