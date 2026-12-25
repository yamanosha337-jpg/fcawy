import { describe, expect, it } from "vitest";
import { extractPageText, pickTacticsSources } from "./tactics-sources";

describe("pickTacticsSources", () => {
  it("routes VS Attack questions to the VSA guide first", () => {
    expect(pickTacticsSources("vs attack tips")[0]?.id).toBe("vs-attack");
    expect(pickTacticsSources("VSA stars")[0]?.id).toBe("vs-attack");
  });
  it("finds Manager Mode and game plan pages", () => {
    const ids = pickTacticsSources("manager mode formation").map((s) => s.id);
    expect(ids).toContain("manager-mode");
  });
  it("returns nothing for unrelated or empty topics", () => {
    expect(pickTacticsSources("recipe for pasta")).toEqual([]);
    expect(pickTacticsSources(" ")).toEqual([]);
  });
});

describe("extractPageText", () => {
  it("keeps headings and list items on separate lines and drops scripts and menus", () => {
    const text = extractPageText("<nav>Menu</nav><script>x()</script><h2>Basic Rules</h2><ul><li>Win: &amp; earn 1 Star</li><li>Draw</li></ul>");
    expect(text).toBe("Basic Rules\nWin: & earn 1 Star\nDraw");
  });
});
