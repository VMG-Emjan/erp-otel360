export type RecipeLine = {
  quantity: number;
  recipeItems: Array<{ ingredientId: string; ingredientName: string; quantityPerPortion: number }>;
};

export type IngredientRequirement = {
  ingredientId: string;
  ingredientName: string;
  quantityBase: number;
};

const round = (value: number) => Number(value.toFixed(3));

export function aggregateRecipeRequirements(lines: RecipeLine[]): IngredientRequirement[] {
  const totals = new Map<string, IngredientRequirement>();
  for (const line of lines) {
    for (const recipe of line.recipeItems) {
      const current = totals.get(recipe.ingredientId);
      totals.set(recipe.ingredientId, {
        ingredientId: recipe.ingredientId,
        ingredientName: recipe.ingredientName,
        quantityBase: round((current?.quantityBase ?? 0) + recipe.quantityPerPortion * line.quantity),
      });
    }
  }
  return [...totals.values()];
}

export function canTransitionRequest(current: string, next: string) {
  return (current === "NEW" && next === "IN_PROGRESS") || (current === "IN_PROGRESS" && next === "COMPLETED");
}

export function isDigitalKeyUsable(input: { keyStatus: string; reservationStatus: string; expiresAt: Date; now?: Date }) {
  const now = input.now ?? new Date();
  return input.keyStatus === "ACTIVE" && input.reservationStatus === "CHECKED_IN" && input.expiresAt.getTime() > now.getTime();
}

export function chooseParkingSpot<T extends { code: string; status: string }>(spots: T[]) {
  return [...spots].sort((a, b) => a.code.localeCompare(b.code, "tr"))[0];
}

export function displayBaseQuantity(quantity: number, baseUnit: string) {
  if (baseUnit === "GRAM" && Math.abs(quantity) >= 1000) return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(quantity / 1000)} kg`;
  if (baseUnit === "MILLILITER" && Math.abs(quantity) >= 1000) return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(quantity / 1000)} L`;
  const suffix = baseUnit === "GRAM" ? "g" : baseUnit === "MILLILITER" ? "ml" : "adet";
  return `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(quantity)} ${suffix}`;
}
