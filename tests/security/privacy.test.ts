import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const code = ["app", "components", "lib"].flatMap(walk).filter((p) => /\.tsx?$/.test(p));
const hits = (files: string[], re: RegExp) => files.filter((p) => re.test(read(p)));

/** If one of these fails, the code now does something /privacy says it does not. Fix the code or the page, not the test. */
describe("the privacy page stays true", () => {
  it("no cookies, browser storage or background beacons in the site", () => {
    expect(hits(code, /localStorage|sessionStorage|indexedDB|document\.cookie|sendBeacon|next\/headers|set-cookie/i)).toEqual([]);
  });

  it("no analytics or tracking package", () => {
    const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).filter((n) => /analytics|speed-insights|sentry|posthog|segment|gtag/i.test(n))).toEqual([]);
  });

  it("only the server talks to another host, and only to the weather service", () => {
    // Every file that fetches anything. A new one must be read, and /privacy checked, before it is added here.
    expect(hits(code, /\bfetch(er)?\(/).sort()).toEqual([
      "components/find/FindSearch.tsx",
      "components/forecast/TonightForecast.tsx",
      "components/ui/CountyForecast.tsx",
      "lib/alerts/index.ts",
      "lib/forecast/nws.ts",
      "lib/live/store.ts",
    ]);
    const hosts = code.flatMap((p) => [...read(p).matchAll(/(?:fetch|fetcher)\(\s*[`"'](https?:\/\/[^/`"']+)/g)].map((m) => m[1]));
    expect([...new Set(hosts)]).toEqual(["https://api.weather.gov"]);
  });

  it("the find page never puts what you type in an address", () => {
    expect(read("components/find/FindSearch.tsx")).not.toMatch(/replaceState|pushState|useRouter|fetch\([^)]*query/);
  });

  it("the extension stores one county, sends one id, and asks for one permission", () => {
    const js = walk("extension").filter((p) => p.endsWith(".js"));
    expect(hits(js, /localStorage|sessionStorage|document\.cookie|storage\.sync|sendBeacon/)).toEqual([]);
    expect(js.flatMap((p) => read(p).match(/fetch\([^,]+/g) ?? []).sort()).toEqual([
      'fetch(core.SITE + "/api/v1/home/" + encodeURIComponent(ccn)',
      'fetch(core.SITE + "/api/v1/tonight"',
    ]);
    expect((JSON.parse(read("extension/manifest.json")) as { permissions: string[] }).permissions).toEqual(["storage"]);
  });

  it("nothing still claims the extension collects or sends nothing", () => {
    expect(hits([...code, "extension/popup.html"], /collects nothing|nothing is collected/i)).toEqual([]);
  });

  it("every footer links to /privacy", () => {
    expect(read("components/ui/SiteFooter.tsx").match(/href="\/privacy"/g)).toHaveLength(2);
  });
});

describe("the extension download", () => {
  it("holds exactly the files in extension/", () => {
    const zip = readFileSync("public/lights-on-extension.zip");
    const packed: Record<string, Buffer> = {};
    for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
      const size = zip.readUInt32LE(at + 18);
      const nameLen = zip.readUInt16LE(at + 26);
      const name = zip.subarray(at + 30, at + 30 + nameLen).toString();
      packed[name] = inflateRawSync(zip.subarray(at + 30 + nameLen, at + 30 + nameLen + size));
      at += 30 + nameLen + size;
    }
    const files = walk("extension").map((p) => path.relative("extension", p));
    expect(Object.keys(packed).sort()).toEqual([...files].sort());
    for (const f of files) expect(packed[f]!.equals(readFileSync(path.join("extension", f))), f).toBe(true);
  });
});
