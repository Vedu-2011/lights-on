import { connection } from "next/server";
import { clampQuery } from "@/components/find/search";
import { SearchPage } from "@/components/ui/SearchPage";
import { pageMeta } from "@/lib/ui/page-meta";
import { ShareAddress } from "@/components/ui/ShareAddress";

type Props = { params: Promise<{ q: string }> };

/** One address for every search, so search engines never list what somebody typed. */
export const metadata = pageMeta({
  title: "Search results — Lights On",
  description: "Nursing homes in the CMS file that match a name, city or ZIP code.",
  path: "/search",
  manyViews: true,
});

/** The page arrives whole, so it reads fine with JavaScript off. */
export const instant = false;

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Made for each search and never saved: every new query would be its own ISR write. */
export default async function Page({ params }: Props) {
  await connection();
  const q = clampQuery(decode((await params).q).trim());
  return (
    <>
      <ShareAddress path={q ? `/search/${encodeURIComponent(q)}` : "/search"} />
      <SearchPage q={q} />
    </>
  );
}
