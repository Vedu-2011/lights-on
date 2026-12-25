import type { MetadataRoute } from "next";
import { STORM_IDS } from "@/components/storm/replay";
import { SITE_URL } from "@/lib/ui/page-meta";

/** The main pages. Home and county pages (thousands) are reached through links, so crawlers are not sent to all of them at once. */
const PATHS = [
  "/",
  "/find",
  "/search",
  "/for-responders",
  "/for-responders/brief",
  "/storm",
  ...STORM_IDS.map((id) => `/storm/${id}`),
  "/method",
  "/research",
  "/developers",
  "/extension",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
