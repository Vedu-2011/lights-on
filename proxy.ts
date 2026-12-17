import { NextResponse, type NextRequest } from "next/server";
import { isMissingPage } from "@/lib/data/known";

/** Path with no page behind it, so Next answers with app/not-found.tsx and a real 404 status. */
const NOT_FOUND_PATH = "/_lights-on-not-found";

/** Unknown CMS numbers and county codes get a real 404 (pages stream with 200 once they start). */
export function proxy(request: NextRequest) {
  if (isMissingPage(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/home/:id", "/county/:id"] };
