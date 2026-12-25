import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { contentSecurityPolicy } from "@/lib/security/headers";

type Rule = { source: string; headers: { key: string; value: string }[] };
const rules = async () => (await nextConfig.headers!()) as Rule[];

describe("safety headers", () => {
  it("sets the policy, referrer, frame and sniffing headers on every page", async () => {
    const all = (await rules()).flatMap((r) => r.headers.map((h) => h.key));
    for (const key of ["Content-Security-Policy", "Referrer-Policy", "X-Frame-Options", "X-Content-Type-Options", "Permissions-Policy"])
      expect(all).toContain(key);
  });

  it("keeps the policy tight: own files only, no plugins, no frames, no eval in production", () => {
    const csp = contentSecurityPolicy();
    for (const part of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "connect-src 'self'"])
      expect(csp).toContain(part);
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/https?:|\*/);
  });

  it("does not name the framework in every answer", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
