import { connection } from "next/server";
import type { z } from "zod";

/** Anyone may call the API from a browser: read-only public data, no cookies, no keys. */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
} as const;

/** Tonight's alerts change every few minutes: let the CDN keep a copy 5 minutes, serve it stale 2 more while it refreshes. */
export const CACHE_LIVE = "public, max-age=60, s-maxage=300, stale-while-revalidate=120";
/** Past storms never change. */
export const CACHE_PAST = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

export type ApiErrorCode = "bad_request" | "not_found" | "server_error";

/** Same error shape from every endpoint: { error: { code, message } }. */
export function apiError(status: 400 | 404 | 500, code: ApiErrorCode, message: string): Response {
  return Response.json({ error: { code, message } }, { status, headers: { ...CORS, "Cache-Control": "no-store" } });
}

/** Check the body against its schema before sending, so the docs and the wire never drift apart. */
export function apiJson<S extends z.ZodType>(schema: S, body: z.input<S>, cache: string): Response {
  return Response.json(schema.parse(body), { headers: { ...CORS, "Cache-Control": cache } });
}

/** CORS preflight. */
export function apiOptions(): Response {
  return new Response(null, { status: 204, headers: CORS });
}

/**
 * Run a handler at request time (never frozen at build) and turn any crash into a friendly 500 JSON.
 * Logs the real error on the server only.
 */
export async function serve(run: () => Promise<Response> | Response): Promise<Response> {
  await connection();
  try {
    return await run();
  } catch (err) {
    console.error("[api/v1]", err);
    return apiError(500, "server_error", "Something went wrong on our side. Please try again in a minute.");
  }
}
