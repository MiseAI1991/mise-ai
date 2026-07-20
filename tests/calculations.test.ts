import { describe, expect, it } from "vitest";
import { calculateIngredient, calculateRecipe, demoRecipe, generateWasteRescue, suggestedOrderDate } from "../lib/calculations";

describe("deterministic costing", () => {
  it("calculates ingredient cost from supplier pack price and pack size", () => {
    const result = calculateIngredient(
      {
        id: "mushroom",
        name: "Mushrooms",
        quantityUsed: 700,
        unit: "g",
        packSize: 2500,
        packPrice: 9.2,
        currentStock: 800,
        safetyStockPercent: 15,
        minimumOrderQuantity: 1,
        leadTimeDays: 1,
        supplier: "Market",
      },
      10,
      42,
    );

    expect(result.costUsed).toBe(2.58);
    expect(result.requiredQuantity).toBe(2940);
    expect(result.safetyStockQuantity).toBe(441);
    expect(result.shortfall).toBe(2581);
    expect(result.packsRequired).toBe(2);
    expect(result.finalOrderQuantity).toBe(5000);
    expect(result.estimatedOrderCost).toBe(18.4);
  });

  it("never suggests a negative order when stock is sufficient", () => {
    const result = calculateIngredient(
      {
        id: "paprika",
        name: "Smoked paprika",
        quantityUsed: 20,
        unit: "g",
        packSize: 500,
        packPrice: 5.5,
        currentStock: 800,
        safetyStockPercent: 10,
        minimumOrderQuantity: 1,
        leadTimeDays: 2,
        supplier: "Dry Store",
      },
      10,
      20,
    );

    expect(result.shortfall).toBe(0);
    expect(result.packsRequired).toBe(0);
    expect(result.estimatedOrderCost).toBe(0);
    expect(result.orderStatus).toBe("Stock sufficient");
  });

  it("protects against division by zero", () => {
    const result = calculateRecipe({
      businessName: "Test",
      dishName: "No yield",
      portions: 0,
      sellingPrice: 0,
      expectedSales: 10,
      forecastDate: "2026-07-22",
      ingredients: [
        {
          id: "x",
          name: "Ingredient",
          quantityUsed: 10,
          unit: "g",
          packSize: 100,
          packPrice: 2,
          currentStock: 0,
          safetyStockPercent: 0,
          minimumOrderQuantity: 1,
          leadTimeDays: 1,
          supplier: "Supplier",
        },
      ],
    });

    expect(result.costPerPortion).toBe(0);
    expect(result.foodCostPercentage).toBe(0);
    expect(result.recommendedPrices["30%"]).toBe(0);
  });

  it("returns a complete demo recipe result", () => {
    const result = calculateRecipe(demoRecipe());

    expect(result.ingredients.length).toBeGreaterThan(10);
    expect(result.costPerPortion).toBeGreaterThan(0);
    expect(result.suggestedOrderValue).toBeGreaterThan(0);
    expect(["Strong", "Review", "High Risk"]).toContain(result.status);
  });

  it("calculates suggested order date from lead time", () => {
    expect(suggestedOrderDate("2026-07-22", 2)).toBe("20 Jul 2026");
  });
});

describe("waste rescue", () => {
  it("prioritises urgent usable stock and calculates commercial figures deterministically", () => {
    const result = generateWasteRescue(
      {
        businessType: "cafe",
        menuStyle: "plant-based brunch",
        portionsRequired: 20,
        equipment: "hob, oven, blender",
        maxPreparationTime: 45,
        outputType: "special",
        maxAdditionalSpend: 12,
        ingredients: [
          {
            id: "mushrooms",
            name: "Mushrooms",
            availableQuantity: 2.5,
            unit: "kg",
            shelfLifeDays: 1,
            useByDate: "2026-07-22",
            storageMethod: "chilled",
            remainingValue: 9,
            state: "raw",
          },
          {
            id: "spinach",
            name: "Spinach",
            availableQuantity: 1,
            unit: "kg",
            shelfLifeDays: 3,
            useByDate: "2026-07-24",
            storageMethod: "chilled",
            remainingValue: 6,
            state: "raw",
          },
        ],
      },
      new Date("2026-07-20T12:00:00"),
    );

    expect(result.suggestions[0].recipeName).toContain("Mushrooms");
    expect(result.suggestions[0].status).toBe("Best use of stock");
    expect(result.suggestions[0].recipeIdeas).toHaveLength(3);
    expect(result.suggestions[0].readyToSellTips.menuName).toContain("Mushrooms");
    expect(result.suggestions[0].readyToSellTips.upsellLine).toContain("Chef");
    expect(result.suggestions[0].rescuedValue).toBeGreaterThan(0);
    expect(result.suggestions[0].suggestedSellingPrice).toBeGreaterThan(result.suggestions[0].costPerPortion);
    expect(result.completionMessage).toContain("still have value");
  });

  it("does not recommend expired ingredients", () => {
    const result = generateWasteRescue(
      {
        businessType: "pub kitchen",
        menuStyle: "classic",
        portionsRequired: 10,
        equipment: "hob",
        maxPreparationTime: 30,
        outputType: "soup",
        maxAdditionalSpend: 0,
        ingredients: [
          {
            id: "tomato",
            name: "Tomatoes",
            availableQuantity: 4,
            unit: "kg",
            shelfLifeDays: 0,
            useByDate: "2026-07-19",
            storageMethod: "chilled",
            remainingValue: 8,
            state: "raw",
          },
        ],
      },
      new Date("2026-07-20T12:00:00"),
    );

    expect(result.suggestions).toHaveLength(0);
    expect(result.unsafeIngredients).toHaveLength(1);
  });
});
