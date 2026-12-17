import { describe, expect, it } from "vitest";
import { homeStatus } from "@/lib/ui/status";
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
    expect(homeStatus({ tags: ["E0015"] }, [c("E0015", "2025-05-01", "2025-06-10")]).text).toBe("Heat and power for food and water · corrected Jun 2025");
  });
  it("uses the most frequent K tag when there is no E tag", () => {
    const s = homeStatus({ tags: ["K0918", "K0911"] }, [c("K0911", "2025-01-01", "2025-02-01"), c("K0918", "2025-01-01", "2025-02-01"), c("K0918", "2024-01-01", "2024-02-01")]);
    expect(s.kind).toBe("c");
    expect(s.text).toBe("Generator testing, cited twice · corrected Feb 2025");
  });
  it("says plainly when there is nothing", () => {
    expect(homeStatus({ tags: [] }, []).kind).toBe("m");
  });
});
