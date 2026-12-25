export interface BudgetItem { id: number; name: string; price: number }

/** Total shard cost vs budget; remaining is negative when over budget. */
export function budgetSummary(budget: number, items: BudgetItem[]) {
  const total = items.reduce((s, i) => s + Math.max(0, i.price || 0), 0);
  const remaining = Math.max(0, budget || 0) - total;
  return { total, remaining, over: remaining < 0, overBy: remaining < 0 ? -remaining : 0 };
}
