import { connection } from "next/server";
import { MAX_QUERY, SearchPage } from "@/components/ui/SearchPage";

type Props = { params: Promise<{ q: string }> };

export const metadata = { title: "Search results — Lights On" };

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
  const q = decode((await params).q).trim().slice(0, MAX_QUERY);
  return <SearchPage q={q} />;
}
