/**
 * Safety headers for every page (next.config.ts). Plain data so the tests can read it.
 *
 * script-src keeps 'unsafe-inline': Next puts its start-up data in inline scripts, and a one-time code (nonce) per visit
 * would need every page rebuilt on every visit. No page puts a visitor's text into HTML without escaping it.
 */
const POLICY: Record<string, string> = {
  "default-src": "'self'",
  "script-src": "'self' 'unsafe-inline'",
  "style-src": "'self' 'unsafe-inline'",
  "img-src": "'self' data:",
  "font-src": "'self'",
  "connect-src": "'self'",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'none'",
};

export function contentSecurityPolicy(isDev = false): string {
  const extra: Record<string, string> = isDev ? { "script-src": " 'unsafe-eval'", "connect-src": " ws:" } : {};
  return Object.entries(POLICY)
    .map(([name, value]) => `${name} ${value}${extra[name] ?? ""}`)
    .join("; ");
}

export const COMMON_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Browser features the site never uses. (Copy buttons need clipboard-write, so it is not listed.)
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
];

export const PAGE_HEADERS = (isDev = false) => [
  { key: "Content-Security-Policy", value: contentSecurityPolicy(isDev) },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

/** Every address except the county card, which other sites may put in a frame and which sets its own policy. */
export const ALL_BUT_EMBED = "/((?!embed/county/[^/]+$).*)";
