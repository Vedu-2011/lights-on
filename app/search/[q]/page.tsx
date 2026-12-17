import { MAX_QUERY, SearchPage } from "@/components/ui/SearchPage";

type Props = { params: Promise<{ q: string }> };

export const metadata = { title: "Search results — Lights On" };

/** One example so the route builds; every other query renders on first visit and is then cached. */
export function generateStaticParams() {
  return [{ q: "seattle" }];
}

function decode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export default async function Page({ params }: Props) {
  "use cache";
  const q = decode((await params).q).trim().slice(0, MAX_QUERY);
  return <SearchPage q={q} />;
}
