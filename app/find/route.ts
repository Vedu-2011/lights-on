import { NextResponse, type NextRequest } from "next/server";

const MAX_QUERY = 80;

/** The search form posts here with GET ?q=…; send the reader to a page that renders fully without JavaScript. */
export function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY);
  const to = q.length >= 2 ? `/search/${encodeURIComponent(q)}` : "/search";
  return NextResponse.redirect(new URL(to, request.url), 303);
}
