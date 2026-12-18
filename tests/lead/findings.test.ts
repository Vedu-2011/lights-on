import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { strongestFindings } from "@/lib/ui/findings";

const made = (over: Record<string, unknown>[]) => ({ findings: over });

describe("strongestFindings", () => {
  it("returns nothing for a missing or broken file", () => {
    expect(strongestFindings(null)).toEqual([]);
    expect(strongestFindings({ nope: 1 })).toEqual([]);
  });

  it("keeps only the ones marked strongest, at most two", () => {
    const f = (id: string, strongest: boolean) => ({ id, title: id, sentence: `${id} said.`, caution: "Careful. More.", strongest });
    const out = strongestFindings(made([f("a", false), f("b", true), f("c", true), f("d", true)]));
    expect(out.map((x) => x.id)).toEqual(["b", "c"]);
    expect(out[0]!.caution).toBe("Careful.");
  });

  it("rewrites the repeat and state-gap findings with their own numbers", () => {
    const out = strongestFindings(
      made([
        { id: "repeat", title: "", strongest: true, sentence: "12 nursing homes were cited (tags E0041 or E0015) twice.", caution: "That is 3.4% of the 350 cited homes. More." },
        { id: "state-gap", title: "", strongest: true, sentence: "In New Example, 5 of 9 nursing homes (55.6%) were cited.", caution: "Across the country 2.1% of homes (1 of 2) were cited." },
      ]),
    );
    expect(out[0]!.sentence).toMatch(/^12 nursing homes were cited for emergency power or planning/);
    expect(out[0]!.caution).toMatch(/3\.4% of the 350 cited homes/);
    expect(out[1]!.sentence).toBe("In New Example, 5 of 9 nursing homes (55.6%) were cited for emergency power or planning, compared with 2.1% across the country.");
    expect(out[1]!.caution).toMatch(/can't tell which/);
  });

  it("falls back to hs3's own sentence (tags dropped) when the wording changes", () => {
    const out = strongestFindings(made([{ id: "repeat", title: "", strongest: true, sentence: "Many homes (tags E0041 or E0015) repeat.", caution: "First. Second." }]));
    expect(out[0]).toEqual({ id: "repeat", sentence: "Many homes repeat.", caution: "First." });
  });

  it("every number on the home page appears in the real findings.json", () => {
    const file = path.join(process.cwd(), "public-data", "findings.json");
    if (!fs.existsSync(file)) return;
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const source = JSON.stringify(raw);
    const out = strongestFindings(raw);
    expect(out.length).toBe(2);
    for (const f of out) {
      for (const n of `${f.sentence} ${f.caution}`.match(/\d[\d,.]*\d|\d/g) ?? []) expect(source).toContain(n);
    }
  });
});
