import { SearchPage } from "@/components/ui/SearchPage";
import { pageMeta } from "@/lib/ui/page-meta";

export const metadata = pageMeta({
  title: "Find a home — Lights On",
  description: "Search every Medicare and Medicaid nursing home in the CMS file by name, city or ZIP code. Works without JavaScript.",
  path: "/search",
});

export default function Page() {
  return <SearchPage q="" />;
}
