import { describe, expect, it } from "vitest";
import { budgetSummary } from "./budget";

describe("budgetSummary", () => {
  it("is within budget", () => {
    expect(budgetSummary(1000, [{ id: 1, name: "A", price: 400 }, { id: 2, name: "B", price: 500 }])).toMatchObject({ total: 900, remaining: 100, over: false });
  });
  it("shows the extra needed as negative when over budget", () => {
    const r = budgetSummary(1000, [{ id: 1, name: "A", price: 800 }, { id: 2, name: "B", price: 450 }]);
    expect(r.remaining).toBe(-250);
    expect(r.over).toBe(true);
    expect(r.overBy).toBe(250);
  });
});
