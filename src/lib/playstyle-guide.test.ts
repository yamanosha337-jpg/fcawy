import { describe, expect, it } from "vitest";
import { getPlaystyleInfo, PLAYSTYLE_GUIDE } from "./playstyle-guide";

describe("playstyle guide", () => {
  it("contains all 22 verified FC Mobile PlayStyles with English and Arabic descriptions", () => {
    expect(PLAYSTYLE_GUIDE).toHaveLength(22);
    for (const item of PLAYSTYLE_GUIDE) {
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.descEn.length).toBeGreaterThan(10);
      expect(item.descAr.length).toBeGreaterThan(10);
    }
  });

  it("looks up PlayStyles by internal id (with level suffix) or display name", () => {
    expect(getPlaystyleInfo("PLAYSTYLE_FINESSE_SHOT_2")?.name).toBe("Finesse Expert");
    expect(getPlaystyleInfo("PLAYSTYLE_DEFLECTOR_3")?.category).toBe("goalkeeping");
    expect(getPlaystyleInfo("Clinical Finisher+")?.id).toBe("PLAYSTYLE_CLINICAL_FINISHER");
    expect(getPlaystyleInfo("UNKNOWN_STYLE")).toBeUndefined();
  });
});
