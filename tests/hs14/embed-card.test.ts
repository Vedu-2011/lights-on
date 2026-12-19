import { describe, expect, it } from "vitest";
import { esc, parseTheme, renderEmbedCard, renderEmbedNotFound, type EmbedCardData } from "@/components/embed/card";

const base: EmbedCardData = {
  fips: "99001",
  countyFull: "Madeup County",
  stateName: "Nowhere",
  homeCount: 12,
  citedCount: 3,
  alertHeadline: "Winter Storm Warning",
  alertUntil: "Sat 6 AM",
  noAlertText: "No winter alert here right now.",
  sample: false,
};

describe("embed card", () => {
  it("shows homes inside the alert and the cited count with a link back", () => {
    const html = renderEmbedCard(base);
    expect(html).toContain("Under a Winter Storm Warning until Sat 6 AM");
    expect(html).toContain("<b>12</b>");
    expect(html).toContain("<b>3</b>");
    expect(html).toContain("cited for emergency power or supplies");
    expect(html).toContain('href="https://lights-on-theta.vercel.app/county/99001"');
  });

  it("says 0 inside an alert when there is no alert", () => {
    const html = renderEmbedCard({ ...base, alertHeadline: null, alertUntil: null });
    expect(html).toContain("No winter alert here right now.");
    expect(html).toContain("homes inside an alert now");
    expect(html).not.toContain("Under a");
  });

  it("uses singular words for one home", () => {
    const html = renderEmbedCard({ ...base, homeCount: 1, citedCount: 1 });
    expect(html).toContain("nursing home inside the alert now");
    expect(html).toContain("was cited");
  });

  it("handles a county with no homes", () => {
    expect(renderEmbedCard({ ...base, homeCount: 0, citedCount: 0 })).toContain("lists no Medicare or Medicaid nursing homes");
  });

  it("escapes text that comes from data", () => {
    const html = renderEmbedCard({ ...base, countyFull: '<script>alert(1)</script> "x"' });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("has no scripts, no cookies code and works in light and dark", () => {
    const auto = renderEmbedCard(base);
    expect(auto).not.toMatch(/<script|document\.cookie/i);
    expect(auto).toContain("prefers-color-scheme:dark");
    expect(renderEmbedCard(base, "dark")).not.toContain("prefers-color-scheme");
    expect(renderEmbedCard(base, "dark")).toContain("--bg:#0D141C");
    expect(renderEmbedCard(base, "light")).toContain("--bg:#F3EFE6");
  });

  it("never says unsafe or dangerous", () => {
    expect(renderEmbedCard(base).toLowerCase()).not.toMatch(/\bunsafe\b|dangerous/);
  });

  it("marks sample data", () => {
    expect(renderEmbedCard({ ...base, sample: true })).toContain("Sample data");
  });

  it("says 'an' before a vowel and names the last end time when there are several events", () => {
    const html = renderEmbedCard({ ...base, alertHeadline: "Ice Storm Warning", otherEvents: ["Wind Advisory"] });
    expect(html).toContain("Under an Ice Storm Warning · also Wind Advisory · the last one ends Sat 6 AM");
    expect(html).not.toContain("until Sat 6 AM");
  });

  it("says the alert is from the last saved copy and may have ended", () => {
    const html = renderEmbedCard({ ...base, savedAt: "Fri 5 PM" });
    expect(html).toContain("from the last saved NWS copy (Fri 5 PM), may have ended");
  });

  it("shows a dash, not a 0, when the alert feed gave nothing", () => {
    const html = renderEmbedCard({ ...base, alertHeadline: null, alertUntil: null, feedAnswered: false });
    expect(html).toContain("<b>–</b>");
    expect(html).toContain("not known right now");
    expect(html).not.toContain("<b>0</b>");
  });

  it("parses the theme and escapes", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("pink")).toBe("auto");
    expect(parseTheme(null)).toBe("auto");
    expect(esc(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
    expect(renderEmbedNotFound()).toContain("County not found");
  });
});
