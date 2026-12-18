import { NextResponse, type NextRequest } from "next/server";
import { isMissingPage, shortSearchPath } from "@/lib/data/known";

/** Path with no page behind it, so Next answers with app/not-found.tsx and a real 404 status. */
const NOT_FOUND_PATH = "/_lights-on-not-found";

/**
 * Unknown CMS numbers, county codes and storm ids get a real 404 (pages stream with 200 once they start).
 * Very long searches are cut to MAX_QUERY letters with a redirect before the page is rendered and cached.
 */
export function proxy(request: NextRequest) {
  const short = shortSearchPath(request.nextUrl.pathname);
  if (short) return NextResponse.redirect(new URL(short, request.url), 308);
  if (isMissingPage(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/home/:id", "/county/:id", "/storm/:id", "/search/:q"] };
