export const UNITS = ["g", "kg", "ml", "litre", "each", "pack", "box", "case"] as const;

export type Unit = (typeof UNITS)[number];

export type IngredientInput = {
  id: string;
  name: string;
  quantityUsed: number;
  unit: Unit;
  packSize: number;
  packPrice: number;
  currentStock: number;
  safetyStockPercent: number;
  minimumOrderQuantity: number;
  leadTimeDays: number;
  supplier: string;
  qualitySpec?: string;
  storageNotes?: string;
};

export type RecipeInput = {
  businessName: string;
  dishName: string;
  portions: number;
  sellingPrice: number;
  expectedSales: number;
  forecastDate: string;
  notes?: string;
  method?: string;
  ingredients: IngredientInput[];
};

export type ProfitabilityStatus = "Strong" | "Review" | "High Risk";
export type OrderStatus = "Order now" | "Stock sufficient" | "Review quantity";

export type IngredientResult = IngredientInput & {
  costUsed: number;
  quantityPerPortion: number;
  requiredQuantity: number;
  safetyStockQuantity: number;
  totalRequired: number;
  shortfall: number;
  packsRequired: number;
  finalOrderQuantity: number;
  estimatedOrderCost: number;
  expectedRemainingStock: number;
  remainingValue: number;
  wasteRisk: "Low" | "Medium" | "High";
  orderStatus: OrderStatus;
  stockOutWarning: string;
  wasteWarning: string;
};

export type RecipeResult = {
  totalRecipeCost: number;
  costPerPortion: number;
  foodCostPercentage: number;
  grossProfitPerPortion: number;
  grossProfitForBatch: number;
  recommendedPrices: Record<"25%" | "30%" | "35%", number>;
  priceDifferences: Record<"25%" | "30%" | "35%", number>;
  status: ProfitabilityStatus;
  statusMessage: string;
  suggestedOrderValue: number;
  wasteRiskValue: number;
  ingredients: IngredientResult[];
};

export type ExcessIngredientState = "raw" | "cooked" | "frozen" | "prepared";
export type RescueOutputType = "special" | "core dish" | "soup" | "sauce" | "side" | "dessert" | "staff meal";
export type RescueStatus =
  | "Best use of stock"
  | "Fastest solution"
  | "Strongest profit potential"
  | "Lowest additional spend"
  | "Best staff meal option";

export type ExcessIngredientInput = {
  id: string;
  name: string;
  availableQuantity: number;
  unit: Unit;
  shelfLifeDays: number;
  useByDate: string;
  storageMethod: string;
  remainingValue: number;
  state: ExcessIngredientState;
  notes?: string;
  allergenInfo?: string;
};

export type WasteRescueInput = {
  businessType: string;
  menuStyle: string;
  portionsRequired: number;
  equipment: string;
  maxPreparationTime: number;
  outputType: RescueOutputType;
  maxAdditionalSpend: number;
  ingredients: ExcessIngredientInput[];
};

export type WasteRescueSuggestion = {
  id: string;
  status: RescueStatus;
  recipeName: string;
  description: string;
  recipeIdeas: string[];
  readyToSellTips: {
    menuName: string;
    menuDescription: string;
    serviceTip: string;
    teamBrief: string;
    upsellLine: string;
    fallbackUse: string;
  };
  ingredientsUsed: Array<{
    id: string;
    name: string;
    quantityUsed: number;
    unit: Unit;
  }>;
  additionalIngredients: string[];
  portions: number;
  preparationTime: number;
  method: string[];
  batchInstructions: string;
  portionControl: string;
  storageGuidance: string;
  serviceInstructions: string;
  likelyAllergens: string[];
  foodSafetyChecks: string[];
  remainingStock: Array<{
    name: string;
    quantity: number;
    unit: Unit;
  }>;
  rescuedValue: number;
  wasteReductionExplanation: string;
  crossUtilisation: string;
  estimatedBatchCost: number;
  costPerPortion: number;
  suggestedSellingPrice: number;
  foodCostPercentage: number;
  grossProfitPerPortion: number;
  estimatedTotalGrossProfit: number;
};

export type WasteRescueResult = {
  suggestions: WasteRescueSuggestion[];
  unsafeIngredients: ExcessIngredientInput[];
  completionMessage: string;
};

const money = (value: number) => Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
const quantity = (value: number) => Math.round((Number.isFinite(value) ? value : 0) * 1000) / 1000;
export const positive = (value: number) => Math.max(0, Number.isFinite(value) ? value : 0);

export function calculateIngredient(
  ingredient: IngredientInput,
  portions: number,
  expectedSales: number,
): IngredientResult {
  const safePortions = positive(portions);
  const safeExpectedSales = positive(expectedSales);
  const quantityUsed = positive(ingredient.quantityUsed);
  const packSize = positive(ingredient.packSize);
  const packPrice = positive(ingredient.packPrice);
  const currentStock = positive(ingredient.currentStock);
  const minimumOrderQuantity = positive(ingredient.minimumOrderQuantity);
  const safetyStockPercent = positive(ingredient.safetyStockPercent);

  const unitCost = packSize > 0 ? packPrice / packSize : 0;
  const costUsed = money(quantityUsed * unitCost);
  const quantityPerPortion = safePortions > 0 ? quantityUsed / safePortions : 0;
  const requiredQuantity = quantity(quantityPerPortion * safeExpectedSales);
  const safetyStockQuantity = quantity(requiredQuantity * (safetyStockPercent / 100));
  const totalRequired = quantity(requiredQuantity + safetyStockQuantity);
  const shortfall = quantity(Math.max(0, totalRequired - currentStock));
  const packBase = packSize > 0 ? Math.ceil(shortfall / packSize) : 0;
  const packsRequired = shortfall > 0 ? Math.max(packBase, minimumOrderQuantity) : 0;
  const finalOrderQuantity = quantity(packsRequired * packSize);
  const estimatedOrderCost = money(packsRequired * packPrice);
  const expectedRemainingStock = quantity(Math.max(0, currentStock + finalOrderQuantity - requiredQuantity));
  const remainingValue = money(expectedRemainingStock * unitCost);
  const excessRatio = requiredQuantity > 0 ? expectedRemainingStock / requiredQuantity : 0;
  const wasteRisk = expectedRemainingStock <= 0 ? "Low" : excessRatio > 0.75 ? "High" : excessRatio > 0.3 ? "Medium" : "Low";
  const stockOutWarning = shortfall > 0 ? `${quantity(shortfall)} ${ingredient.unit} short before ordering.` : "Current stock covers the forecast.";
  const wasteWarning =
    wasteRisk === "High"
      ? `Ordering ${packsRequired} pack(s) leaves about ${expectedRemainingStock} ${ingredient.unit}. Check cross-use before placing the order.`
      : wasteRisk === "Medium"
        ? `Some stock remains after the forecast. Check shelf life and prep plan.`
        : "Waste risk looks controlled.";
  const orderStatus: OrderStatus =
    shortfall === 0 ? "Stock sufficient" : wasteRisk === "High" && packsRequired > 0 ? "Review quantity" : "Order now";

  return {
    ...ingredient,
    quantityUsed,
    packSize,
    packPrice,
    currentStock,
    safetyStockPercent,
    minimumOrderQuantity,
    costUsed,
    quantityPerPortion: quantity(quantityPerPortion),
    requiredQuantity,
    safetyStockQuantity,
    totalRequired,
    shortfall,
    packsRequired,
    finalOrderQuantity,
    estimatedOrderCost,
    expectedRemainingStock,
    remainingValue,
    wasteRisk,
    orderStatus,
    stockOutWarning,
    wasteWarning,
  };
}

export function calculateRecipe(input: RecipeInput): RecipeResult {
  const portions = positive(input.portions);
  const sellingPrice = positive(input.sellingPrice);
  const expectedSales = positive(input.expectedSales);
  const ingredients = input.ingredients.map((ingredient) => calculateIngredient(ingredient, portions, expectedSales));
  const totalRecipeCost = money(ingredients.reduce((sum, ingredient) => sum + ingredient.costUsed, 0));
  const costPerPortion = portions > 0 ? money(totalRecipeCost / portions) : 0;
  const foodCostPercentage = sellingPrice > 0 ? money((costPerPortion / sellingPrice) * 100) : 0;
  const grossProfitPerPortion = money(sellingPrice - costPerPortion);
  const grossProfitForBatch = money(grossProfitPerPortion * portions);
  const recommendedPrices = {
    "25%": costPerPortion > 0 ? money(costPerPortion / 0.25) : 0,
    "30%": costPerPortion > 0 ? money(costPerPortion / 0.3) : 0,
    "35%": costPerPortion > 0 ? money(costPerPortion / 0.35) : 0,
  };
  const priceDifferences = {
    "25%": money(sellingPrice - recommendedPrices["25%"]),
    "30%": money(sellingPrice - recommendedPrices["30%"]),
    "35%": money(sellingPrice - recommendedPrices["35%"]),
  };
  const status: ProfitabilityStatus =
    foodCostPercentage < 30 ? "Strong" : foodCostPercentage <= 35 ? "Review" : "High Risk";
  const statusMessage =
    status === "Strong"
      ? "This dish has a healthy margin. Protect it through consistent portions and purchasing."
      : status === "Review"
        ? "This dish has potential. Review purchasing, selling price or portion size."
        : "This dish needs attention and could weaken profitability if left unchanged.";

  return {
    totalRecipeCost,
    costPerPortion,
    foodCostPercentage,
    grossProfitPerPortion,
    grossProfitForBatch,
    recommendedPrices,
    priceDifferences,
    status,
    statusMessage,
    suggestedOrderValue: money(ingredients.reduce((sum, ingredient) => sum + ingredient.estimatedOrderCost, 0)),
    wasteRiskValue: money(ingredients.reduce((sum, ingredient) => sum + ingredient.remainingValue, 0)),
    ingredients,
  };
}

export function suggestedOrderDate(forecastDate: string, leadTimeDays: number): string {
  if (!forecastDate) return "Set a service date";
  const date = new Date(`${forecastDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "Check date";
  date.setDate(date.getDate() - positive(leadTimeDays));
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function likelyAllergens(ingredients: IngredientInput[]): string[] {
  const found = new Set<string>();
  const checks: Array<[RegExp, string]> = [
    [/(bread|flour|wheat|barley|rye|oat|croissant|pasta|bun)/i, "Cereals containing gluten"],
    [/(milk|butter|cheese|cream|yoghurt)/i, "Milk"],
    [/(egg|mayonnaise)/i, "Eggs"],
    [/(soya|soy|edamame|tofu|tempeh)/i, "Soya"],
    [/(sesame|tahini)/i, "Sesame"],
    [/(almond|hazelnut|cashew|walnut|pecan|pistachio)/i, "Nuts"],
    [/(peanut)/i, "Peanuts"],
    [/(mustard)/i, "Mustard"],
    [/(celery)/i, "Celery"],
    [/(sulphite|wine|vinegar)/i, "Sulphites"],
  ];
  ingredients.forEach((ingredient) => {
    checks.forEach(([pattern, allergen]) => {
      if (pattern.test(ingredient.name) || pattern.test(ingredient.qualitySpec ?? "")) found.add(allergen);
    });
  });
  return [...found].sort();
}

function allergenListFromNames(names: string[], extra: string[]): string[] {
  const ingredientInputs: IngredientInput[] = names.map((name, index) => ({
    id: `allergen-${index}`,
    name,
    quantityUsed: 0,
    unit: "g",
    packSize: 0,
    packPrice: 0,
    currentStock: 0,
    safetyStockPercent: 0,
    minimumOrderQuantity: 0,
    leadTimeDays: 0,
    supplier: "",
    qualitySpec: extra.join(" "),
  }));
  return [...new Set([...likelyAllergens(ingredientInputs), ...extra.filter(Boolean)])].sort();
}

function isExpired(ingredient: ExcessIngredientInput, today = new Date()): boolean {
  const shelfLifeExpired = positive(ingredient.shelfLifeDays) <= 0;
  if (!ingredient.useByDate) return shelfLifeExpired;
  const useBy = new Date(`${ingredient.useByDate}T23:59:59`);
  return shelfLifeExpired || (!Number.isNaN(useBy.getTime()) && useBy < today);
}

function rescueName(type: RescueOutputType, main: string, secondary?: string): string {
  const pair = secondary ? `${main} and ${secondary}` : main;
  const names: Record<RescueOutputType, string> = {
    special: `${pair} kitchen special`,
    "core dish": `${pair} menu plate`,
    soup: `${pair} rescue soup`,
    sauce: `${pair} house sauce`,
    side: `${pair} service side`,
    dessert: `${pair} rescue dessert`,
    "staff meal": `${pair} staff meal`,
  };
  return names[type];
}

function recipeIdeasFor(type: RescueOutputType, selected: ExcessIngredientInput[], menuStyle: string): string[] {
  const main = selected[0]?.name || "excess stock";
  const secondary = selected[1]?.name;
  const pair = secondary ? `${main} with ${secondary}` : main;
  const style = menuStyle ? `${menuStyle} ` : "";
  const ideas: Record<RescueOutputType, string[]> = {
    special: [
      `${pair} on toast with a sharp dressing and fresh garnish`,
      `Warm ${pair} hash served as a limited ${style}special`,
      `${pair} small plate with a simple sauce and measured garnish`,
    ],
    "core dish": [
      `${pair} bowl with a base already on the menu`,
      `${pair} plate with sauce, garnish and controlled portion size`,
      `${pair} filling for pancakes, toast, pasta or a jacket potato special`,
    ],
    soup: [
      `${pair} soup finished with herb oil or plant-based cream`,
      `Roasted ${pair} soup with croutons or toasted seeds if available`,
      `${pair} broth base that can also become a sauce tomorrow`,
    ],
    sauce: [
      `${pair} sauce for mains, sides or staff food`,
      `${pair} puree folded through pasta, grains or toast toppings`,
      `${pair} dressing or relish for specials and sandwiches`,
    ],
    side: [
      `${pair} roasted side with measured portions`,
      `${pair} salad or warm garnish for brunch plates`,
      `${pair} tray-bake side that can support multiple dishes`,
    ],
    dessert: [
      `${pair} crumble, compote or tray-bake if the ingredient suits sweet prep`,
      `${pair} dessert special using pantry staples only`,
      `${pair} staff dessert if commercial quality is not strong enough`,
    ],
    "staff meal": [
      `${pair} staff meal with rice, pasta, bread or potatoes already on site`,
      `${pair} tray bake for the team before service`,
      `${pair} soup or stew for staff food if it needs using quickly`,
    ],
  };
  return ideas[type];
}

function readyToSellTipsFor(
  type: RescueOutputType,
  selected: ExcessIngredientInput[],
  suggestedSellingPrice: number,
): WasteRescueSuggestion["readyToSellTips"] {
  const main = selected[0]?.name || "rescue stock";
  const secondary = selected[1]?.name;
  const pair = secondary ? `${main} and ${secondary}` : main;
  const price = suggestedSellingPrice > 0 ? `Aim around £${suggestedSellingPrice.toFixed(2)} if the portion and market feel right.` : "Keep this as staff food rather than a sales item.";
  const fallback = secondary
    ? `If it does not sell, use the ${main.toLowerCase()} and ${secondary.toLowerCase()} prep in staff food, soup, toast, pasta or a side.`
    : `If it does not sell, use the ${main.toLowerCase()} prep in staff food, soup, toast, pasta or a side.`;
  const tips: Record<RescueOutputType, WasteRescueSuggestion["readyToSellTips"]> = {
    special: {
      menuName: `${pair} Special`,
      menuDescription: `Limited special using good stock from today’s kitchen prep, served simply and confidently.`,
      serviceTip: `Put it on the specials board for one service only. ${price}`,
      teamBrief: `Tell the team this is a limited dish designed to use fresh stock while it is still at its best.`,
      upsellLine: `“Chef has made a small batch today, so it is only available while it lasts.”`,
      fallbackUse: fallback,
    },
    "core dish": {
      menuName: `${pair} Plate`,
      menuDescription: `A controlled portion dish built around rescued stock, suitable as a short-run menu item.`,
      serviceTip: `Plate consistently and only keep it on the menu if the margin and feedback are strong. ${price}`,
      teamBrief: `Explain the portion size clearly so every plate protects the margin.`,
      upsellLine: `“This one is a fresh kitchen plate with a small-batch prep.”`,
      fallbackUse: fallback,
    },
    soup: {
      menuName: `${pair} Soup`,
      menuDescription: `Comforting house soup made from stock that needs using, finished cleanly for service.`,
      serviceTip: `Sell as a soup of the day with bread or garnish already in house. ${price}`,
      teamBrief: `Check the garnish, serving temperature and portion ladle before service.`,
      upsellLine: `“Soup of the day is a small batch from the kitchen this morning.”`,
      fallbackUse: `If it does not sell, chill safely and use only within verified holding guidance, or convert into sauce if safe.`,
    },
    sauce: {
      menuName: `${pair} Sauce`,
      menuDescription: `House sauce that can lift existing dishes without adding a new full menu item.`,
      serviceTip: `Use as an add-on or sauce across dishes rather than selling it alone. Price through the dish it supports.`,
      teamBrief: `Tell the pass which dishes can take the sauce and how much to use each time.`,
      upsellLine: `“We can add today’s house sauce to that if you’d like.”`,
      fallbackUse: `Use across starters, mains, sides or staff food before the safe holding window closes.`,
    },
    side: {
      menuName: `${pair} Side`,
      menuDescription: `Simple side dish using stock that needs moving quickly and consistently.`,
      serviceTip: `Offer as a side or brunch add-on. ${price}`,
      teamBrief: `Keep portions measured so the batch lasts for the planned number of servings.`,
      upsellLine: `“There is a small side special today if you want something extra with that.”`,
      fallbackUse: fallback,
    },
    dessert: {
      menuName: `${pair} Dessert`,
      menuDescription: `Small dessert special using suitable rescued stock and pantry basics.`,
      serviceTip: `Only sell if the ingredient is genuinely suitable for dessert and quality is strong. ${price}`,
      teamBrief: `Check allergens and quality before mentioning it to guests.`,
      upsellLine: `“We have a small dessert special made in-house today.”`,
      fallbackUse: `If quality is not strong enough for guests, use for staff food only if safe.`,
    },
    "staff meal": {
      menuName: `${pair} Staff Meal`,
      menuDescription: `A simple team meal that uses stock responsibly without forcing it onto guests.`,
      serviceTip: "Do not sell this. Use it to feed the team and protect stock value.",
      teamBrief: "Label it as staff food and keep it separate from customer service prep.",
      upsellLine: "Not for customers.",
      fallbackUse: "If it cannot be safely used for staff food, do not use it.",
    },
  };
  return tips[type];
}

function additionalIngredientsFor(type: RescueOutputType): string[] {
  const map: Record<RescueOutputType, string[]> = {
    special: ["base seasoning", "acid or dressing", "fresh garnish if already available"],
    "core dish": ["base seasoning", "main carbohydrate or protein already on site", "sauce or dressing"],
    soup: ["onion or mirepoix", "stock", "seasoning", "cream or plant-based finish if suitable"],
    sauce: ["oil", "acid", "seasoning", "herbs if available"],
    side: ["seasoning", "oil or plant-based spread", "fresh herb finish if available"],
    dessert: ["sugar", "flour or crumb if suitable", "cream or plant-based alternative if suitable"],
    "staff meal": ["rice, bread or pasta already on site", "seasoning", "sauce base"],
  };
  return map[type];
}

function preparationTimeFor(type: RescueOutputType, maxPreparationTime: number, ingredientCount: number): number {
  const base: Record<RescueOutputType, number> = {
    sauce: 20,
    side: 25,
    "staff meal": 30,
    soup: 45,
    special: 50,
    "core dish": 60,
    dessert: 55,
  };
  return Math.max(10, Math.min(positive(maxPreparationTime) || base[type], base[type] + ingredientCount * 5));
}

function usageRatio(index: number, type: RescueOutputType): number {
  if (type === "staff meal") return index === 0 ? 0.85 : 0.55;
  if (type === "sauce") return index === 0 ? 0.7 : 0.35;
  if (type === "side") return index === 0 ? 0.75 : 0.45;
  if (type === "soup") return index === 0 ? 0.9 : 0.65;
  return index === 0 ? 0.8 : 0.55;
}

function cookingActionFor(type: RescueOutputType, selected: ExcessIngredientInput[]): string {
  const names = selected.map((ingredient) => ingredient.name).join(" and ");
  const actions: Record<RescueOutputType, string> = {
    special: `Cook ${names} as the main topping or filling, then finish with acid, seasoning and garnish.`,
    "core dish": `Build ${names} into a complete plate with a base, sauce and measured garnish.`,
    soup: `Sweat the base, add ${names}, cover with stock and simmer until ready to blend or serve chunky.`,
    sauce: `Cook ${names} down gently, blend or chop to the right texture, then balance with oil, acid and seasoning.`,
    side: `Roast, saute or dress ${names} so it can be served quickly beside an existing main dish.`,
    dessert: `Only use ${names} for dessert if the ingredient suits sweet preparation, then bake, compote or crumble it safely.`,
    "staff meal": `Cook ${names} into a simple tray, soup, hash or pan meal for the team before service.`,
  };
  return actions[type];
}

export function generateWasteRescue(input: WasteRescueInput, today = new Date()): WasteRescueResult {
  const portions = Math.max(1, Math.floor(positive(input.portionsRequired)));
  const maxAdditionalSpend = money(positive(input.maxAdditionalSpend));
  const safeIngredients = input.ingredients
    .map((ingredient) => ({
      ...ingredient,
      availableQuantity: positive(ingredient.availableQuantity),
      shelfLifeDays: positive(ingredient.shelfLifeDays),
      remainingValue: money(positive(ingredient.remainingValue)),
    }))
    .filter((ingredient) => ingredient.name.trim() && ingredient.availableQuantity > 0);
  const unsafeIngredients = safeIngredients.filter((ingredient) => isExpired(ingredient, today));
  const usableIngredients = safeIngredients
    .filter((ingredient) => !isExpired(ingredient, today))
    .sort((a, b) => a.shelfLifeDays - b.shelfLifeDays || b.remainingValue - a.remainingValue);

  const statuses: RescueStatus[] =
    input.outputType === "staff meal"
      ? ["Best staff meal option", "Fastest solution", "Lowest additional spend", "Best use of stock", "Strongest profit potential"]
      : ["Best use of stock", "Fastest solution", "Strongest profit potential", "Lowest additional spend", "Best staff meal option"];

  const suggestions = usableIngredients.slice(0, 5).map((main, index) => {
    const secondary = usableIngredients.find((ingredient) => ingredient.id !== main.id);
    const selected = [main, ...(secondary ? [secondary] : [])].slice(0, index % 2 === 0 ? 2 : 1);
    const ingredientsUsed = selected.map((ingredient, ingredientIndex) => ({
      id: ingredient.id,
      name: ingredient.name,
      quantityUsed: quantity(ingredient.availableQuantity * usageRatio(ingredientIndex, input.outputType)),
      unit: ingredient.unit,
    }));
    const rescuedValue = money(
      ingredientsUsed.reduce((sum, used) => {
        const source = selected.find((ingredient) => ingredient.id === used.id);
        const unitValue = source && source.availableQuantity > 0 ? source.remainingValue / source.availableQuantity : 0;
        return sum + used.quantityUsed * unitValue;
      }, 0),
    );
    const additionalSpendUsed =
      maxAdditionalSpend > 0
        ? money(Math.min(maxAdditionalSpend, Math.max(0, portions * 0.35), Math.max(0, rescuedValue * 0.3)))
        : 0;
    const estimatedBatchCost = money(rescuedValue + additionalSpendUsed);
    const costPerPortion = money(estimatedBatchCost / portions);
    const suggestedSellingPrice = input.outputType === "staff meal" ? 0 : money(costPerPortion / 0.3);
    const foodCostPercentage = suggestedSellingPrice > 0 ? money((costPerPortion / suggestedSellingPrice) * 100) : 0;
    const grossProfitPerPortion = suggestedSellingPrice > 0 ? money(suggestedSellingPrice - costPerPortion) : 0;
    const estimatedTotalGrossProfit = money(grossProfitPerPortion * portions);

    return {
      id: `rescue-${main.id}-${index}`,
      status: statuses[index],
      recipeName: rescueName(input.outputType, main.name, selected[1]?.name),
      description: `A practical ${input.outputType} for ${input.businessType || "the kitchen"} with a ${input.menuStyle || "flexible"} menu style.`,
      recipeIdeas: recipeIdeasFor(input.outputType, selected, input.menuStyle),
      readyToSellTips: readyToSellTipsFor(input.outputType, selected, suggestedSellingPrice),
      ingredientsUsed,
      additionalIngredients: additionalIngredientsFor(input.outputType),
      portions,
      preparationTime: preparationTimeFor(input.outputType, input.maxPreparationTime, selected.length),
      method: [
        `Check ${selected.map((ingredient) => ingredient.name).join(" and ")} first. Do not use anything spoiled, expired or with uncertain storage history.`,
        `Weigh out the rescued stock: ${ingredientsUsed.map((ingredient) => `${ingredient.quantityUsed} ${ingredient.unit} ${ingredient.name}`).join(", ")}.`,
        "Wash, trim, chop or portion the ingredients as needed. Keep usable trim separate for stock, sauce or staff food.",
        cookingActionFor(input.outputType, selected),
        `Portion into ${portions} controlled servings and label the batch clearly.`,
        "Taste, adjust seasoning, brief the team and record what was used so the stock count stays correct.",
      ],
      batchInstructions: `Batch for ${portions} portions. Keep the rescued ingredient visible in the prep list so the team uses it first.`,
      portionControl: `Use measured portions of about ${quantity(ingredientsUsed.reduce((sum, ingredient) => sum + ingredient.quantityUsed, 0) / portions)} total ${ingredientsUsed[0]?.unit ?? "units"} rescued stock per portion, adjusted by ingredient.`,
      storageGuidance: `Store according to current method: ${main.storageMethod || "verify storage method before use"}. Date label after preparation.`,
      serviceInstructions:
        input.outputType === "staff meal"
          ? "Serve promptly to the team and do not hold beyond safe limits."
          : "Serve as a limited run and brief the team that it is designed to protect stock value.",
      likelyAllergens: allergenListFromNames(
        selected.map((ingredient) => ingredient.name),
        selected.map((ingredient) => ingredient.allergenInfo ?? "").filter(Boolean),
      ),
      foodSafetyChecks: [
        "Do not use if the ingredient is spoiled, expired or has uncertain storage history.",
        "Verify cooking, cooling, reheating, freezing and hot-holding rules before service.",
        "Confirm allergen and cross-contamination risks before listing or serving.",
      ],
      remainingStock: selected.map((ingredient) => {
        const used = ingredientsUsed.find((item) => item.id === ingredient.id);
        return {
          name: ingredient.name,
          quantity: quantity(ingredient.availableQuantity - (used?.quantityUsed ?? 0)),
          unit: ingredient.unit,
        };
      }),
      rescuedValue,
      wasteReductionExplanation: `This uses the highest-priority stock first: ${main.name} has ${main.shelfLifeDays} day(s) usable life and ${money(main.remainingValue)} estimated value remaining.`,
      crossUtilisation:
        input.outputType === "sauce"
          ? "The sauce can also support starters, mains, sides or staff food."
          : input.outputType === "soup"
            ? "The base can become soup, a sauce, a pie filling or staff food."
            : "The preparation can be adapted into toast, pasta, salad, sandwich filling, sides or staff food if quality and allergens allow.",
      estimatedBatchCost,
      costPerPortion,
      suggestedSellingPrice,
      foodCostPercentage,
      grossProfitPerPortion,
      estimatedTotalGrossProfit,
    } satisfies WasteRescueSuggestion;
  });

  return {
    suggestions,
    unsafeIngredients,
    completionMessage: suggestions.length
      ? "We’ve got you, Chef. These ingredients still have value."
      : "No safe rescue suggestion yet. Add usable ingredients with clear dates and storage history.",
  };
}

export function demoRecipe(): RecipeInput {
  return {
    businessName: "Mise AI Sample Kitchen",
    dishName: "Plant-Based Full English",
    portions: 10,
    sellingPrice: 15.5,
    expectedSales: 42,
    forecastDate: "2026-07-22",
    notes: "Sample data for demonstration only. Prices, stock and sales forecast are placeholders.",
    method:
      "Roast tomatoes and mushrooms. Crisp hash browns. Warm beans with smoked paprika. Toast bread to order, finish with avocado, spinach, pea shoots and amaranth garnish.",
    ingredients: [
      ["Tomatoes", 900, "g", 5000, 7.5, 1200, 10, 1, 2, "Fresh Direct", "ripe but firm and suitable for grilling", "Keep chilled and use oldest first"],
      ["Hash browns", 10, "each", 50, 18, 18, 10, 1, 3, "Frozen Supplier", "even size, crisping well from frozen", "Frozen storage"],
      ["Mushrooms", 700, "g", 2500, 9.2, 800, 15, 1, 1, "Market Supplier", "firm, dry and without dark spots", "Short shelf life once opened"],
      ["Avocado", 5, "each", 24, 21.6, 8, 10, 1, 2, "Produce Hub", "mixed ripeness suitable for two days of service", "Check ripeness daily"],
      ["Bread", 10, "each", 24, 8.4, 20, 5, 1, 1, "Local Bakery", "thick-cut sourdough slices", "Freeze surplus if quality allows"],
      ["Plant-based spread", 180, "g", 2000, 6.8, 650, 10, 1, 2, "Wholefoods", "neutral flavour suitable for toast", "Keep sealed and chilled"],
      ["Butter beans", 1200, "g", 2500, 4.9, 900, 10, 1, 2, "Dry Store", "tender beans with clean brine", "Once opened, refrigerate and date label"],
      ["Baked beans", 1500, "g", 2600, 5.1, 1400, 10, 1, 2, "Dry Store", "rich tomato sauce, vegan suitable", "Once opened, refrigerate and date label"],
      ["Edamame", 500, "g", 1000, 4.75, 200, 10, 1, 2, "Frozen Supplier", "bright green, podded beans", "Frozen storage"],
      ["Smoked paprika", 20, "g", 500, 5.5, 280, 5, 1, 5, "Dry Store", "smoky, fresh aroma", "Dry storage"],
      ["Spinach", 350, "g", 1000, 5.8, 120, 15, 1, 1, "Fresh Direct", "fresh, dry and without yellow leaves", "High waste risk if over-ordered"],
      ["Pea shoots", 120, "g", 500, 6.2, 60, 20, 1, 1, "Market Supplier", "fresh and crisp with no wilting", "Very short shelf life"],
      ["Amaranth garnish", 50, "g", 250, 4.5, 90, 20, 1, 1, "Market Supplier", "vibrant leaves, no bruising", "Use quickly after delivery"],
    ].map(([name, quantityUsed, unit, packSize, packPrice, currentStock, safetyStockPercent, minimumOrderQuantity, leadTimeDays, supplier, qualitySpec, storageNotes], index) => ({
      id: `demo-${index}`,
      name: String(name),
      quantityUsed: Number(quantityUsed),
      unit: unit as Unit,
      packSize: Number(packSize),
      packPrice: Number(packPrice),
      currentStock: Number(currentStock),
      safetyStockPercent: Number(safetyStockPercent),
      minimumOrderQuantity: Number(minimumOrderQuantity),
      leadTimeDays: Number(leadTimeDays),
      supplier: String(supplier),
      qualitySpec: String(qualitySpec),
      storageNotes: String(storageNotes),
    })),
  };
}
