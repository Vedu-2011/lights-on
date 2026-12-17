import { describe, expect, it } from "vitest";
import { correctionLine, homeStatus } from "@/lib/ui/status";
import type { Citation } from "@/lib/schema";

const c = (tag: string, date: string, fix: string | null): Citation => ({
  tag, date, description: "Made-up rule.", scopeSeverity: "F", corrected: fix !== null, correctionDate: fix,
  correctionStatus: "x", cycle: 1, standard: true, complaint: false,
});

describe("homeStatus", () => {
  it("leads with the E tag and flags a missing correction date", () => {
    const s = homeStatus({ tags: ["E0041", "K0918"] }, [c("E0041", "2025-03-04", null), c("E0041", "2024-02-09", "2024-03-15"), c("K0918", "2025-03-04", "2025-04-18")]);
    expect(s).toEqual({ kind: "a", text: "Emergency power, cited twice · no correction date listed", noDate: true });
  });
  it("shows the latest correction month for corrected tags", () => {
    expect(homeStatus({ tags: ["E0015"] }, [c("E0015", "2025-05-01", "2025-06-10")]).text).toBe("Heat and power for food and water · CMS lists it corrected Jun 2025");
  });
  it("uses the most frequent K tag when there is no E tag", () => {
    const s = homeStatus({ tags: ["K0918", "K0911"] }, [c("K0911", "2025-01-01", "2025-02-01"), c("K0918", "2025-01-01", "2025-02-01"), c("K0918", "2024-01-01", "2024-02-01")]);
    expect(s.kind).toBe("c");
    expect(s.text).toBe("Generator testing, cited twice · CMS lists it corrected Feb 2025");
  });
  it("ties a missing date to the tag that lacks it, not another tag", () => {
    const s = homeStatus({ tags: ["K0918", "K0911"] }, [c("K0911", "2025-01-01", "2025-02-01"), c("K0911", "2024-01-01", "2024-02-01"), c("K0918", "2025-01-01", null)]);
    expect(s.text).toBe("Generator testing · no correction date listed");
  });
  it("never calls a plan of correction corrected", () => {
    const plan = { ...c("E0041", "2025-01-01", "2025-02-01"), corrected: false, correctionStatus: "Deficient, Provider has plan of correction" };
    expect(homeStatus({ tags: ["E0041"] }, [plan]).text).toBe("Emergency power · not listed as corrected");
    expect(correctionLine(plan)).toEqual({ kind: "s", text: "Not listed as corrected. CMS status: provider has plan of correction, dated Feb 1, 2025" });
    expect(correctionLine(c("E0041", "2025-01-01", "2025-02-01")).text).toBe("CMS lists it as corrected on Feb 1, 2025");
    expect(correctionLine(c("E0041", "2025-01-01", null)).text).toBe("No correction date listed");
  });
  it("says plainly when there is nothing", () => {
    expect(homeStatus({ tags: [] }, []).kind).toBe("m");
  });
});
