import { describe, expect, it } from "vitest";
import { playstyleIconCandidates, playstyleName } from "./playstyle-icons";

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

  it("prefers the API icon, then exact level-matched CDN alias, then local fallback", () => {
    const withApi = playstyleIconCandidates("PLAYSTYLE_AERIAL_DEFENSE_1", "https://cdn/x_1.png");
    expect(withApi[0]).toBe("https://cdn/x_1.png");
    expect(withApi).toContain("/playstyles/precision-header.png");

    const finesse2 = playstyleIconCandidates("PLAYSTYLE_FINESSE_SHOT_2");
    expect(finesse2[0]).toBe("https://cdn.fcmobileforum.com/icons/playstyles/playstyle_256_PLAYSTYLE_POWER_FINESSE_2.png");
    expect(finesse2).toContain("/playstyles/finesse-expert.png");

    const aerial2 = playstyleIconCandidates("PLAYSTYLE_AERIAL_DEFENSE_2");
    expect(aerial2[0]).toBe("https://cdn.fcmobileforum.com/icons/playstyles/playstyle_256_PLAYSTYLE_AERIAL_MASTER_2.png");
    expect(aerial2).toContain("/playstyles/precision-header.png");
  });

  it("uses the in-game name and level marks", () => {
    expect(playstyleName("PLAYSTYLE_AERIAL_DEFENSE_1")).toBe("Precision Header");
    expect(playstyleName("PLAYSTYLE_AERIAL_DEFENSE_2")).toBe("Precision Header+");
    expect(playstyleName("PLAYSTYLE_STAND_TACKLE_MASTER_3")).toBe("Anticipate++");
    expect(playstyleName("PLAYSTYLE_FINESSE_SHOT_1")).toBe("Finesse Expert");
    expect(playstyleName("PLAYSTYLE_SOMETHING_NEW_1")).toBe("SOMETHING NEW");
  });
});
