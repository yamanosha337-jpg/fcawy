import { describe, expect, it } from "vitest";
import { playstyleIconCandidates } from "./playstyle-icons";

describe("playstyleIconCandidates", () => {
  const api = "https://cdn.fcmobileforum.com/icons/playstyles/playstyle_256_PLAYSTYLE_AERIAL_MASTER_1.png";
  it("tries the API icon first, then size and level variants, then name-based guesses", () => {
    const list = playstyleIconCandidates("PLAYSTYLE_AERIAL_DEFENSE_1", api);
    expect(list[0]).toBe(api);
    expect(list).toContain(api.replace("_256_", "_128_"));
    expect(list).toContain(api.replace("_1.png", "_0.png"));
    expect(list.some((u) => u.endsWith("PLAYSTYLE_AERIAL_DEFENSE_1.png"))).toBe(true);
    expect(new Set(list).size).toBe(list.length);
  });
  it("still returns guesses when the API gave no icon", () => {
    expect(playstyleIconCandidates("PLAYSTYLE_X_2").length).toBeGreaterThan(3);
  });
});
