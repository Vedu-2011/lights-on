import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  HomeSchema,
  CitationsFileSchema,
  AlertsResponseSchema,
  MetaSchema,
} from "@/lib/schema";

const sample = (f: string) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "../../public-data/sample", f), "utf8"));

const REAL = path.join(process.env.HOME ?? "", "Hackathons/_data/lightson/work/hs3/public-data");
const hasReal = fs.existsSync(path.join(REAL, "homes.json"));
const real = (f: string) => JSON.parse(fs.readFileSync(path.join(REAL, f), "utf8"));

describe("samples", () => {
  it("parse: homes", () => {
    expect(z.array(HomeSchema).parse(sample("homes.json"))).toHaveLength(5);
  });
  it("parse: citations", () => {
    expect(Object.keys(CitationsFileSchema.parse(sample("citations-ZZ.json")))).toHaveLength(2);
  });
  it("parse: alerts", () => {
    expect(AlertsResponseSchema.parse(sample("alerts.json")).counties).toHaveLength(2);
  });
  it("parse: meta", () => {
    expect(MetaSchema.parse(sample("meta.json")).release).toBe("2026-12-02");
  });
  it("rejects a bad county code", () => {
    const bad = { ...sample("homes.json")[0], countyFips: "12" };
    expect(HomeSchema.safeParse(bad).success).toBe(false);
  });
});

describe.skipIf(!hasReal)("real pipeline output (first 50 records)", () => {
  it("homes.json", () => {
    expect(z.array(HomeSchema).parse(real("homes.json").slice(0, 50))).toHaveLength(50);
  });
  it("meta.json", () => {
    MetaSchema.parse(real("meta.json"));
  });
  it("citations/<STATE>.json for every state", () => {
    const dir = path.join(REAL, "citations");
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      const entries = Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
      CitationsFileSchema.parse(Object.fromEntries(entries.slice(0, 50)));
    }
  });
});

describe.skipIf(!fs.existsSync(path.join(process.env.HOME ?? "", "Hackathons/_data/lightson/work/hs4/public-data/alerts-snapshot.json")))(
  "alerts snapshot from alerts lane",
  () => {
    it("parses", () => {
      const p = path.join(process.env.HOME ?? "", "Hackathons/_data/lightson/work/hs4/public-data/alerts-snapshot.json");
      AlertsResponseSchema.parse(JSON.parse(fs.readFileSync(p, "utf8")));
    });
  },
);
