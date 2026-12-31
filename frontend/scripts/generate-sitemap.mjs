import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, "..");
const contentDir = path.join(frontendDir, "content");
const outPath = path.join(frontendDir, "public", "sitemap.xml");
const SITE_URL = "https://operatingsystemlearn.vercel.app";

const slugs = [];
function walk(dir) {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith(".mdx")) {
      slugs.push(entry.name.replace(/\.mdx$/, "").replace(/^\d+-\d+-/, ""));
    }
  }
}
walk(contentDir);

const staticRoutes = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/learn", changefreq: "weekly", priority: "0.9" },
  { path: "/practice", changefreq: "weekly", priority: "0.9" },
  { path: "/contributing", changefreq: "monthly", priority: "0.5" },
  { path: "/verify", changefreq: "monthly", priority: "0.4" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/cookies", changefreq: "yearly", priority: "0.3" },
];

const entries = [
  ...staticRoutes.map(
    (r) =>
      `  <url>\n    <loc>${SITE_URL}${r.path}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
  ),
  ...slugs.map(
    (slug) =>
      `  <url>\n    <loc>${SITE_URL}/learn/${slug}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
  ),
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  "</urlset>",
  "",
].join("\n");

fs.writeFileSync(outPath, xml, "utf8");
console.log(
  `Generated sitemap.xml with ${staticRoutes.length} static routes and ${slugs.length} lessons (${entries.length} total URLs).`,
);
