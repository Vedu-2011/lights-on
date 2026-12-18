import { z } from "zod";

/** public-data/findings.json (made by hs3). Only the fields the home page reads. */
const FindingsFile = z.object({
  findings: z.array(
    z.object({ id: z.string(), title: z.string(), sentence: z.string(), caution: z.string(), strongest: z.boolean().optional() }),
  ),
});
export type Finding = z.infer<typeof FindingsFile>["findings"][number];

/** One plain sentence + its careful caveat, for the home page. */
export type PlainFinding = { id: string; sentence: string; caution: string };

const HOW_MANY = 2;

/** First sentence of a paragraph ("A. B." → "A."). */
function firstSentence(text: string): string {
  const m = /^.*?[.!?](?=\s|$)/.exec(text.trim());
  return m ? m[0] : text.trim();
}

/** Drops "(tags E0041 or E0015)" — the home page says it in words; /method shows the tags. */
const plainTags = (text: string) => text.replace(/\s*\(tags? E\d{4}(?: or E\d{4})?\)/g, "");

/**
 * Shorter words for the two findings hs3 marked strongest. The numbers are read out of hs3's own text, so a
 * republished file can't leave old numbers here; if the text no longer matches, hs3's sentence is used as written.
 */
function plain(f: Finding): PlainFinding {
  if (f.id === "repeat") {
    const n = /^([\d,]+) nursing homes/.exec(f.sentence);
    const pct = /([\d.]+)% of the ([\d,]+) cited homes/.exec(f.caution);
    if (n && pct) {
      return {
        id: f.id,
        sentence: `${n[1]} nursing homes were cited for emergency power or planning on two or more different inspection days in the last three years.`,
        caution: `That is ${pct[1]}% of the ${pct[2]} cited homes. A citation means an inspector wrote it up. It does not mean anyone was hurt.`,
      };
    }
  }
  if (f.id === "state-gap") {
    const s = /^In ([A-Z][A-Za-z ]+?), ([\d,]+) of ([\d,]+) nursing homes \(([\d.]+)%\)/.exec(f.sentence);
    const us = /Across the country ([\d.]+)% of homes/.exec(f.caution);
    if (s && us) {
      return {
        id: f.id,
        sentence: `In ${s[1]}, ${s[2]} of ${s[3]} nursing homes (${s[4]}%) were cited for emergency power or planning, compared with ${us[1]}% across the country.`,
        caution:
          "A gap this big may come from how each state's inspectors write up these rules, not only from how ready the homes are. This data can't tell which.",
      };
    }
  }
  return { id: f.id, sentence: plainTags(f.sentence), caution: firstSentence(f.caution) };
}

/** The findings marked strongest (first two), in plain words. Empty if the file is missing or not the right shape. */
export function strongestFindings(raw: unknown): PlainFinding[] {
  const parsed = FindingsFile.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.findings
    .filter((f) => f.strongest)
    .slice(0, HOW_MANY)
    .map(plain);
}
