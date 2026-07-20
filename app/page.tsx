"use client";

import {
  CookingPot,
  FileText,
  Leaf,
  PackageCheck,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  ExcessIngredientInput,
  RecipeInput,
  RescueOutputType,
  UNITS,
  WasteRescueInput,
  calculateRecipe,
  demoRecipe,
  generateWasteRescue,
  likelyAllergens,
  suggestedOrderDate,
} from "../lib/calculations";

const STORAGE_KEY = "mise-ai-current-recipe";
const RESCUE_STORAGE_KEY = "mise-ai-waste-rescue";
const OUTPUT_TYPES: RescueOutputType[] = ["special", "core dish", "soup", "sauce", "side", "dessert", "staff meal"];
const STOCK_STATES = ["raw", "cooked", "frozen", "prepared"] as const;
const RESCUE_BATCH_SIZES = [5, 10, 15, 20];

const blankIngredient = () => ({
  id: crypto.randomUUID(),
  name: "",
  quantityUsed: 0,
  unit: "g" as const,
  packSize: 0,
  packPrice: 0,
  currentStock: 0,
  safetyStockPercent: 10,
  minimumOrderQuantity: 1,
  leadTimeDays: 1,
  supplier: "",
  qualitySpec: "",
  storageNotes: "",
});

const emptyRecipe: RecipeInput = {
  businessName: "",
  dishName: "",
  portions: 10,
  sellingPrice: 0,
  expectedSales: 0,
  forecastDate: "",
  notes: "",
  method: "",
  ingredients: [blankIngredient()],
};

const blankExcessIngredient = (): ExcessIngredientInput => ({
  id: crypto.randomUUID(),
  name: "",
  availableQuantity: 0,
  unit: "kg",
  shelfLifeDays: 1,
  useByDate: "",
  storageMethod: "",
  remainingValue: 0,
  state: "raw",
  notes: "",
  allergenInfo: "",
});

const emptyRescue: WasteRescueInput = {
  businessType: "",
  menuStyle: "",
  portionsRequired: 10,
  equipment: "",
  maxPreparationTime: 45,
  outputType: "special",
  maxAdditionalSpend: 0,
  ingredients: [blankExcessIngredient()],
};

const demoRescue = (): WasteRescueInput => ({
  businessType: "independent cafe",
  menuStyle: "plant-based brunch",
  portionsRequired: 10,
  equipment: "hob, oven, blender, fryer",
  maxPreparationTime: 45,
  outputType: "special",
  maxAdditionalSpend: 14,
  ingredients: [
    {
      id: "rescue-mushrooms",
      name: "Mushrooms",
      availableQuantity: 2.4,
      unit: "kg",
      shelfLifeDays: 1,
      useByDate: "2026-07-22",
      storageMethod: "chilled in prep fridge",
      remainingValue: 8.8,
      state: "raw",
      notes: "Opened box from weekend prep.",
      allergenInfo: "",
    },
    {
      id: "rescue-spinach",
      name: "Spinach",
      availableQuantity: 1.2,
      unit: "kg",
      shelfLifeDays: 2,
      useByDate: "2026-07-23",
      storageMethod: "chilled, sealed tub",
      remainingValue: 6.6,
      state: "raw",
      notes: "Use before leaves soften.",
      allergenInfo: "",
    },
    {
      id: "rescue-bread",
      name: "Sourdough bread",
      availableQuantity: 18,
      unit: "each",
      shelfLifeDays: 2,
      useByDate: "2026-07-23",
      storageMethod: "dry store, wrapped",
      remainingValue: 6.3,
      state: "prepared",
      notes: "Good for toast or crumbs.",
      allergenInfo: "Cereals containing gluten",
    },
  ],
});

const currency = (value: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(value);

const number = (value: number) =>
  new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(value);

function metricLabel(label: string, value: string, help: string) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{help}</p>
    </article>
  );
}

export default function Home() {
  const [recipe, setRecipe] = useState<RecipeInput>(emptyRecipe);
  const [rescue, setRescue] = useState<WasteRescueInput>(emptyRescue);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [rescueComplete, setRescueComplete] = useState(false);
  const [savedState, setSavedState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [rescueSavedState, setRescueSavedState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [rescueError, setRescueError] = useState("");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const savedRecipe = JSON.parse(saved) as RecipeInput;
        setRecipe(savedRecipe);
        setAnalysisComplete(Boolean(savedRecipe.dishName && savedRecipe.ingredients?.length));
      } catch {
        setError("Saved recipe could not be loaded. Start fresh or use the sample dish.");
      }
    } else {
      setRecipe(demoRecipe());
      setAnalysisComplete(true);
    }
    const savedRescue = window.localStorage.getItem(RESCUE_STORAGE_KEY);
    if (savedRescue) {
      try {
        const savedWasteRescue = JSON.parse(savedRescue) as WasteRescueInput;
        setRescue(savedWasteRescue);
        setRescueComplete(Boolean(savedWasteRescue.ingredients?.length));
      } catch {
        setRescueError("Saved Waste Rescue stock could not be loaded. Start fresh or use the sample rescue.");
      }
    } else {
      setRescue(demoRescue());
      setRescueComplete(true);
    }
  }, []);

  const result = useMemo(() => calculateRecipe(recipe), [recipe]);
  const rescueResult = useMemo(() => generateWasteRescue(rescue), [rescue]);
  const allergens = useMemo(() => likelyAllergens(recipe.ingredients), [recipe.ingredients]);
  const valid =
    recipe.dishName.trim().length > 0 &&
    recipe.portions > 0 &&
    recipe.sellingPrice > 0 &&
    recipe.expectedSales > 0 &&
    recipe.ingredients.some((ingredient) => ingredient.name.trim() && ingredient.quantityUsed > 0);
  const rescueValid =
    rescue.portionsRequired > 0 &&
    rescue.maxPreparationTime > 0 &&
    rescue.ingredients.some((ingredient) => ingredient.name.trim() && ingredient.availableQuantity > 0);

  const updateRecipe = <K extends keyof RecipeInput>(key: K, value: RecipeInput[K]) => {
    setRecipe((current) => ({ ...current, [key]: value }));
  };

  const updateIngredient = (id: string, key: string, value: string | number) => {
    setRecipe((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, [key]: value } : ingredient,
      ),
    }));
  };

  const updateRescue = <K extends keyof WasteRescueInput>(key: K, value: WasteRescueInput[K]) => {
    setRescue((current) => ({ ...current, [key]: value }));
  };

  const updateExcessIngredient = (id: string, key: keyof ExcessIngredientInput, value: string | number) => {
    setRescue((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, [key]: value } : ingredient,
      ),
    }));
  };

  const addIngredient = () => {
    setRecipe((current) => ({ ...current, ingredients: [...current.ingredients, blankIngredient()] }));
  };

  const removeIngredient = (id: string) => {
    setRecipe((current) => ({
      ...current,
      ingredients: current.ingredients.length === 1 ? current.ingredients : current.ingredients.filter((i) => i.id !== id),
    }));
  };

  const addExcessIngredient = () => {
    setRescue((current) => ({ ...current, ingredients: [...current.ingredients, blankExcessIngredient()] }));
  };

  const removeExcessIngredient = (id: string) => {
    setRescue((current) => ({
      ...current,
      ingredients:
        current.ingredients.length === 1 ? current.ingredients : current.ingredients.filter((ingredient) => ingredient.id !== id),
    }));
  };

  const runAnalysis = () => {
    if (!valid) {
      setError("Add a dish name, yield, selling price, expected sales and at least one ingredient quantity.");
      return;
    }
    setError("");
    setAnalysisComplete(true);
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const saveRecipe = () => {
    setSavedState("saving");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recipe));
      setSavedState("saved");
      setTimeout(() => setSavedState("idle"), 1800);
    } catch {
      setSavedState("error");
    }
  };

  const runRescue = () => {
    if (!rescueValid) {
      setRescueError("Add at least one usable excess ingredient, portions required and maximum prep time.");
      return;
    }
    setRescueError("");
    setRescueComplete(true);
    setTimeout(() => document.getElementById("waste-rescue-results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const saveRescue = () => {
    setRescueSavedState("saving");
    try {
      window.localStorage.setItem(RESCUE_STORAGE_KEY, JSON.stringify(rescue));
      setRescueSavedState("saved");
      setTimeout(() => setRescueSavedState("idle"), 1800);
    } catch {
      setRescueSavedState("error");
    }
  };

  const useDemo = () => {
    setRecipe(demoRecipe());
    setAnalysisComplete(true);
    setError("");
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const useRescueDemo = () => {
    setRescue(demoRescue());
    setRescueComplete(true);
    setRescueError("");
    setTimeout(() => document.getElementById("waste-rescue")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const useEverythingDemo = () => {
    setRecipe(demoRecipe());
    setAnalysisComplete(true);
    setRescue(demoRescue());
    setRescueComplete(true);
    setError("");
    setRescueError("");
    setTimeout(() => document.getElementById("app-launcher")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const openOrderingDemo = () => {
    setRecipe(demoRecipe());
    setAnalysisComplete(true);
    setError("");
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const openReportDemo = () => {
    setRecipe(demoRecipe());
    setAnalysisComplete(true);
    setError("");
    setTimeout(() => document.getElementById("report")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const printDemoReport = () => {
    setRecipe(demoRecipe());
    setAnalysisComplete(true);
    setError("");
    setTimeout(() => window.print(), 250);
  };

  const useWasteWatchStock = () => {
    const stock = wasteRows.slice(0, 5).map((ingredient) => ({
      id: `watch-${ingredient.id}`,
      name: ingredient.name,
      availableQuantity: ingredient.expectedRemainingStock,
      unit: ingredient.unit,
      shelfLifeDays: ingredient.wasteRisk === "High" ? 1 : ingredient.wasteRisk === "Medium" ? 2 : 4,
      useByDate: "",
      storageMethod: ingredient.storageNotes || "Check current storage before use",
      remainingValue: ingredient.remainingValue,
      state: "raw" as const,
      notes: ingredient.wasteWarning,
      allergenInfo: "",
    }));
    if (!stock.length) {
      setRescueError("Run a dish analysis with remaining stock first, or enter Waste Rescue ingredients manually.");
      return;
    }
    setRescue((current) => ({ ...current, ingredients: stock }));
    setRescueComplete(false);
    setRescueError("");
    setTimeout(() => document.getElementById("waste-rescue")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const chefNote =
    result.status === "Strong"
      ? "Food cost is within your target range."
      : result.status === "Review"
        ? "Consider increasing the selling price by £0.50 to improve your margin."
        : "Review the portion size or selling price before service.";

  const orderRows = result.ingredients.filter((ingredient) => ingredient.name.trim());
  const wasteRows = orderRows.filter((ingredient) => ingredient.expectedRemainingStock > 0);

  return (
    <main>
      <section className="hero" id="home">
        <nav className="topbar" aria-label="Main navigation">
          <a className="brand" href="#home" aria-label="Mise AI home">
            <span className="brand-mark">
              <Image src="/mise-ai-logo.png" alt="" width={48} height={48} priority />
            </span>
            <span>
              <strong>Mise AI</strong>
              <small>Built from real kitchen experience.</small>
            </span>
          </a>
          <div>
            <a href="#workspace">Recipe Builder</a>
            <a href="#results">Costing</a>
            <a href="#waste-rescue">Waste Rescue</a>
            <a href="#ordering">Ordering</a>
            <button type="button" className="ghost-button" onClick={useDemo}>
              <Sparkles aria-hidden="true" /> See Demo
            </button>
          </div>
        </nav>

        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Built by a chef, for chefs.</p>
            <div className="hero-logo-lockup">
              <Image src="/mise-ai-logo.png" alt="Mise AI logo" width={168} height={168} priority />
              <h1>Cost smarter. Waste less. Cook more.</h1>
            </div>
            <p>
              Built by a chef, for chefs. Mise AI helps independent kitchens cost recipes
              accurately, reduce food waste and make better operational decisions.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href="#workspace">
                Start Costing
              </a>
              <button type="button" className="secondary-button" onClick={useEverythingDemo}>
                See Demo
              </button>
            </div>
          </div>
          <div className="service-board" aria-label="Mise AI workflow preview">
            <div>
              <CookingPot aria-hidden="true" />
              <span>Recipe</span>
            </div>
            <div>
              <TrendingUp aria-hidden="true" />
              <span>Profit</span>
            </div>
            <div>
              <PackageCheck aria-hidden="true" />
              <span>Order</span>
            </div>
            <div>
              <Leaf aria-hidden="true" />
              <span>Waste</span>
            </div>
            <div>
              <Sparkles aria-hidden="true" />
              <span>Waste Rescue</span>
            </div>
          </div>
        </div>
      </section>

      <section className="app-launcher" id="app-launcher">
        <div className="section-heading">
          <p className="eyebrow">Kitchen Overview</p>
          <h2>Let’s get today’s costing sorted.</h2>
        </div>
        <div className="chef-kuba-strip">
          <strong>Great work, Chef.</strong>
          <span>Demo data is ready so you can try the app without setting anything up.</span>
        </div>
        <div className="launcher-grid">
          <button type="button" className="launcher-card" onClick={useDemo}>
            <CookingPot aria-hidden="true" />
            <strong>Recipe Builder</strong>
            <span>Check the dish and ingredients.</span>
          </button>
          <button type="button" className="launcher-card primary-launcher" onClick={useDemo}>
            <TrendingUp aria-hidden="true" />
            <strong>Costing</strong>
            <span>Calculate cost, price and margin.</span>
          </button>
          <button type="button" className="launcher-card" onClick={openOrderingDemo}>
            <PackageCheck aria-hidden="true" />
            <strong>Ordering</strong>
            <span>See what stock needs ordering.</span>
          </button>
          <button type="button" className="launcher-card" onClick={useRescueDemo}>
            <Leaf aria-hidden="true" />
            <strong>Waste Rescue</strong>
            <span>Turn surplus stock into dishes.</span>
          </button>
        </div>
      </section>

      <section className="workspace" id="workspace">
        <div className="section-heading">
          <p className="eyebrow">Change the recipe</p>
          <h2>Recipe Builder</h2>
        </div>

        {error ? <div className="error-state">{error}</div> : null}

        <details className="edit-details">
          <summary>Change recipe details and ingredients</summary>
          <div className="form-grid">
          <section className="panel">
            <h3>Business details</h3>
            <div className="input-grid">
              <label>
                Business name
                <input value={recipe.businessName} onChange={(e) => updateRecipe("businessName", e.target.value)} />
              </label>
              <label>
                Dish name
                <input required value={recipe.dishName} onChange={(e) => updateRecipe("dishName", e.target.value)} />
              </label>
              <label>
                Recipe yield
                <input min="1" type="number" value={recipe.portions} onChange={(e) => updateRecipe("portions", Number(e.target.value))} />
              </label>
              <label>
                Selling price per portion
                <input min="0" step="0.01" type="number" value={recipe.sellingPrice} onChange={(e) => updateRecipe("sellingPrice", Number(e.target.value))} />
              </label>
              <label>
                Expected portions to sell
                <input min="0" type="number" value={recipe.expectedSales} onChange={(e) => updateRecipe("expectedSales", Number(e.target.value))} />
              </label>
              <label>
                Forecast date
                <input type="date" value={recipe.forecastDate} onChange={(e) => updateRecipe("forecastDate", e.target.value)} />
              </label>
            </div>
            <label>
              Optional notes
              <textarea value={recipe.notes} onChange={(e) => updateRecipe("notes", e.target.value)} />
            </label>
            <label>
              Preparation method
              <textarea value={recipe.method} onChange={(e) => updateRecipe("method", e.target.value)} />
            </label>
          </section>

          <section className="panel">
            <h3>Recipe Builder</h3>
            <p className="muted">Enter supplier pack prices and stock. Mise AI uses fixed maths for every figure.</p>
            <div className="ingredient-stack">
              {recipe.ingredients.map((ingredient, index) => (
                <article className="ingredient-card" key={ingredient.id}>
                  <header>
                    <strong>Ingredient {index + 1}</strong>
                    <button type="button" className="icon-button" onClick={() => removeIngredient(ingredient.id)} aria-label={`Remove ingredient ${index + 1}`}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </header>
                  <div className="ingredient-grid">
                    <label>
                      Name
                      <input value={ingredient.name} onChange={(e) => updateIngredient(ingredient.id, "name", e.target.value)} />
                    </label>
                    <label>
                      Quantity in recipe
                      <input min="0" step="0.001" type="number" value={ingredient.quantityUsed} onChange={(e) => updateIngredient(ingredient.id, "quantityUsed", Number(e.target.value))} />
                    </label>
                    <label>
                      Unit
                      <select value={ingredient.unit} onChange={(e) => updateIngredient(ingredient.id, "unit", e.target.value)}>
                        {UNITS.map((unit) => <option key={unit}>{unit}</option>)}
                      </select>
                    </label>
                    <label>
                      Supplier pack size
                      <input min="0" step="0.001" type="number" value={ingredient.packSize} onChange={(e) => updateIngredient(ingredient.id, "packSize", Number(e.target.value))} />
                    </label>
                    <label>
                      Pack price
                      <input min="0" step="0.01" type="number" value={ingredient.packPrice} onChange={(e) => updateIngredient(ingredient.id, "packPrice", Number(e.target.value))} />
                    </label>
                    <label>
                      Current usable stock
                      <input min="0" step="0.001" type="number" value={ingredient.currentStock} onChange={(e) => updateIngredient(ingredient.id, "currentStock", Number(e.target.value))} />
                    </label>
                    <label>
                      Safety stock %
                      <input min="0" max="100" type="number" value={ingredient.safetyStockPercent} onChange={(e) => updateIngredient(ingredient.id, "safetyStockPercent", Number(e.target.value))} />
                    </label>
                    <label>
                      Minimum packs
                      <input min="0" type="number" value={ingredient.minimumOrderQuantity} onChange={(e) => updateIngredient(ingredient.id, "minimumOrderQuantity", Number(e.target.value))} />
                    </label>
                    <label>
                      Lead time days
                      <input min="0" type="number" value={ingredient.leadTimeDays} onChange={(e) => updateIngredient(ingredient.id, "leadTimeDays", Number(e.target.value))} />
                    </label>
                    <label>
                      Preferred supplier
                      <input value={ingredient.supplier} onChange={(e) => updateIngredient(ingredient.id, "supplier", e.target.value)} />
                    </label>
                    <label className="wide">
                      Quality specification
                      <input value={ingredient.qualitySpec} onChange={(e) => updateIngredient(ingredient.id, "qualitySpec", e.target.value)} />
                    </label>
                    <label className="wide">
                      Storage or shelf-life notes
                      <input value={ingredient.storageNotes} onChange={(e) => updateIngredient(ingredient.id, "storageNotes", e.target.value)} />
                    </label>
                  </div>
                </article>
              ))}
            </div>
            <div className="button-row">
              <button type="button" className="secondary-button" onClick={addIngredient}>
                <Plus aria-hidden="true" /> Add ingredient
              </button>
              <button type="button" className="secondary-button" onClick={saveRecipe}>
                <Save aria-hidden="true" /> {savedState === "saving" ? "Saving..." : savedState === "saved" ? "Saved" : "Save locally"}
              </button>
              <button type="button" className="primary-button" onClick={runAnalysis}>
                Calculate Cost
              </button>
            </div>
            {savedState === "error" ? <p className="error-text">Local save failed in this browser.</p> : null}
          </section>
          </div>
        </details>
      </section>

      <section className="results" id="results" aria-live="polite">
        <div className="section-heading">
          <p className="eyebrow">Chef’s quick check</p>
          <h2>Kitchen Overview</h2>
        </div>

        {!analysisComplete ? (
          <div className="empty-state">Load the sample dish or complete the workspace to see costing, stock, ordering and waste guidance.</div>
        ) : (
          <>
            <div className={`status-strip ${result.status.toLowerCase().replace(" ", "-")}`}>
              <strong>Great work, Chef.</strong>
              <span>Recipe cost calculated successfully.</span>
            </div>

            <div className="metrics hero-metrics">
              {metricLabel("Cost per portion", currency(result.costPerPortion), "Ingredient cost for one plated portion.")}
              {metricLabel("Suggested selling price", currency(result.recommendedPrices["30%"]), "A strong price at 30% food cost.")}
              {metricLabel("Gross profit", currency(result.grossProfitPerPortion), "Profit before overheads per portion.")}
              {metricLabel("Food cost %", `${number(result.foodCostPercentage)}%`, "How much of the selling price is ingredients.")}
            </div>

            <section className="cost-summary panel">
              <h3>Nice work, Chef.</h3>
              <p>Cost per portion: <strong>{currency(result.costPerPortion)}</strong></p>
              <p>Suggested selling price: <strong>{currency(result.recommendedPrices["30%"])}</strong></p>
              <p>Estimated gross profit: <strong>{currency(result.grossProfitPerPortion)}</strong></p>
              <p>Food cost: <strong>{number(result.foodCostPercentage)}%</strong></p>
              <div className="chef-insight">{chefNote}</div>
            </section>

            <section className="panel" id="ordering">
              <h3>Ordering</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ingredient</th>
                      <th>Status</th>
                      <th>Required</th>
                      <th>Packs</th>
                      <th>Purchased</th>
                      <th>Cost</th>
                      <th>Supplier</th>
                      <th>Order date</th>
                      <th>Expected remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderRows.map((ingredient) => (
                      <tr key={ingredient.id}>
                        <td>
                          <strong>{ingredient.name}</strong>
                          <small>{ingredient.qualitySpec || "No quality specification added"}</small>
                        </td>
                        <td><span className={`pill ${ingredient.orderStatus.toLowerCase().replaceAll(" ", "-")}`}>{ingredient.orderStatus}</span></td>
                        <td>{number(ingredient.totalRequired)} {ingredient.unit}</td>
                        <td>{ingredient.packsRequired}</td>
                        <td>{number(ingredient.finalOrderQuantity)} {ingredient.unit}</td>
                        <td>{currency(ingredient.estimatedOrderCost)}</td>
                        <td>{ingredient.supplier || "Not set"}<small>{ingredient.leadTimeDays} day lead time</small></td>
                        <td>{suggestedOrderDate(recipe.forecastDate, ingredient.leadTimeDays)}</td>
                        <td>{number(ingredient.expectedRemainingStock)} {ingredient.unit}<small>{ingredient.stockOutWarning}</small></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <h3>Waste Watch</h3>
              <div className="waste-grid">
                {wasteRows.length === 0 ? (
                  <div className="empty-state">No meaningful excess stock is showing from this forecast.</div>
                ) : (
                  wasteRows.map((ingredient) => (
                    <article className="waste-card" key={ingredient.id}>
                      <header>
                        <Leaf aria-hidden="true" />
                        <strong>{ingredient.name}</strong>
                        <span>{ingredient.wasteRisk} risk</span>
                      </header>
                      <p>{number(ingredient.expectedRemainingStock)} {ingredient.unit} remaining, worth about {currency(ingredient.remainingValue)}.</p>
                      <p>{ingredient.storageNotes || "Check storage, shelf life and prep date before service."}</p>
                      <p>{ingredient.wasteWarning} Consider a special, smaller batch, staff food or another recipe.</p>
                    </article>
                  ))
                )}
              </div>
              <p className="warning-copy">
                Food safety, storage, freezing and allergen decisions must be verified by the business.
              </p>
            </section>

            <section className="insight-grid">
              <article className="panel">
                <h3>Profit Advice</h3>
                <ul className="plain-list">
                  <li>Review the highest-cost ingredient before changing the full recipe.</li>
                  <li>Protect the margin with measured portions during every service.</li>
                  <li>Check whether a different supplier pack size would reduce leftover value.</li>
                </ul>
              </article>
              <article className="panel">
                <h3>Allergen Guidance</h3>
                <p>{allergens.length ? allergens.join(", ") : "No likely major UK allergens detected from the ingredient names."}</p>
                <p className="warning-copy">
                  Allergen information generated by Mise AI is guidance only. Ingredients, supplier specifications, recipes and cross-contamination risks must be professionally verified before service.
                </p>
              </article>
              <article className="panel chef-note">
                <h3>Chef’s Note</h3>
                <p>{chefNote}</p>
              </article>
            </section>

            <section className="panel recipe-report" id="report">
              <header className="report-header">
                <div>
                  <p className="eyebrow">Recipe Report</p>
                  <h3>{recipe.dishName || "Untitled dish"}</h3>
                  <p>{recipe.businessName || "Business name not set"}</p>
                </div>
                <button type="button" className="secondary-button no-print" onClick={() => window.print()}>
                  <Printer aria-hidden="true" /> Print report
                </button>
              </header>
              <div className="report-grid">
                <div>
                  <h4>Recipe</h4>
                  <p>Yield: {recipe.portions} portions</p>
                  <p>Portion size: based on entered recipe quantities</p>
                  <p>Cost per portion: {currency(result.costPerPortion)}</p>
                  <p>Selling price: {currency(recipe.sellingPrice)}</p>
                  <p>Gross profit: {currency(result.grossProfitPerPortion)} per portion</p>
                  <p>Food cost: {number(result.foodCostPercentage)}%</p>
                </div>
                <div>
                  <h4>Preparation plan</h4>
                  <p>{recipe.method || "Add a practical method so another team member can prepare the dish consistently."}</p>
                  <p>Batch notes: prepare to forecast, label surplus and keep portion control consistent.</p>
                  <p>Service: reheat or finish only where safe and suitable for the ingredient.</p>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Ingredient</th>
                      <th>Recipe quantity</th>
                      <th>Cost used</th>
                      <th>Quality</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderRows.map((ingredient) => (
                      <tr key={ingredient.id}>
                        <td>{ingredient.name}</td>
                        <td>{number(ingredient.quantityUsed)} {ingredient.unit}</td>
                        <td>{currency(ingredient.costUsed)}</td>
                        <td>{ingredient.qualitySpec || "Check supplier specification"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </section>

      <section className="waste-rescue-section" id="waste-rescue">
        <div className="section-heading">
          <p className="eyebrow">Waste Rescue</p>
          <h2>Turn surplus ingredients into profitable dishes.</h2>
        </div>

        {rescueError ? <div className="error-state">{rescueError}</div> : null}

        <div className="dashboard-options">
          <button type="button" className="option-card" onClick={useRescueDemo}>
            <Sparkles aria-hidden="true" />
            <strong>Load sample rescue</strong>
            <span>See the feature with realistic cafe stock.</span>
          </button>
          <button type="button" className="option-card" onClick={useWasteWatchStock}>
            <Leaf aria-hidden="true" />
            <strong>Use Waste Watch stock</strong>
            <span>Pull leftovers from the dish analysis above.</span>
          </button>
        </div>

        <details className="edit-details rescue-edit-details">
          <summary>Change surplus stock or batch size</summary>
          <div className="form-grid rescue-form-grid">
          <section className="panel">
            <h3>Kitchen brief</h3>
            <div className="input-grid">
              <label>
                Business type
                <input value={rescue.businessType} onChange={(e) => updateRescue("businessType", e.target.value)} />
              </label>
              <label>
                Menu style
                <input value={rescue.menuStyle} onChange={(e) => updateRescue("menuStyle", e.target.value)} />
              </label>
              <label>
                Batch size
                <input min="1" type="number" value={rescue.portionsRequired} onChange={(e) => updateRescue("portionsRequired", Number(e.target.value))} />
              </label>
              <label>
                Maximum prep time
                <input min="1" type="number" value={rescue.maxPreparationTime} onChange={(e) => updateRescue("maxPreparationTime", Number(e.target.value))} />
              </label>
              <label>
                Desired output
                <select value={rescue.outputType} onChange={(e) => updateRescue("outputType", e.target.value as RescueOutputType)}>
                  {OUTPUT_TYPES.map((type) => <option key={type}>{type}</option>)}
                </select>
              </label>
              <label>
                Max additional spend
                <input min="0" step="0.01" type="number" value={rescue.maxAdditionalSpend} onChange={(e) => updateRescue("maxAdditionalSpend", Number(e.target.value))} />
              </label>
            </div>
            <div className="batch-size-buttons" aria-label="Waste Rescue batch size">
              {RESCUE_BATCH_SIZES.map((size) => (
                <button
                  type="button"
                  className={rescue.portionsRequired === size ? "active" : ""}
                  key={size}
                  onClick={() => updateRescue("portionsRequired", size)}
                >
                  {size} batch
                </button>
              ))}
            </div>
            <label>
              Available equipment
              <textarea value={rescue.equipment} onChange={(e) => updateRescue("equipment", e.target.value)} placeholder="Hob, oven, blender, fryer..." />
            </label>
            <p className="muted">
              Financial figures use entered remaining stock value plus the maximum additional spend allowance. Mise AI does not invent supplier prices or stock quantities.
            </p>
          </section>

          <section className="panel">
            <h3>Excess ingredients</h3>
            <p className="muted">Prioritise stock with short shelf life, clear storage history and meaningful value.</p>
            <div className="ingredient-stack">
              {rescue.ingredients.map((ingredient, index) => (
                <article className="ingredient-card" key={ingredient.id}>
                  <header>
                    <strong>Excess item {index + 1}</strong>
                    <button type="button" className="icon-button" onClick={() => removeExcessIngredient(ingredient.id)} aria-label={`Remove excess item ${index + 1}`}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </header>
                  <div className="ingredient-grid">
                    <label>
                      Ingredient name
                      <input value={ingredient.name} onChange={(e) => updateExcessIngredient(ingredient.id, "name", e.target.value)} />
                    </label>
                    <label>
                      Available quantity
                      <input min="0" step="0.001" type="number" value={ingredient.availableQuantity} onChange={(e) => updateExcessIngredient(ingredient.id, "availableQuantity", Number(e.target.value))} />
                    </label>
                    <label>
                      Unit
                      <select value={ingredient.unit} onChange={(e) => updateExcessIngredient(ingredient.id, "unit", e.target.value)}>
                        {UNITS.map((unit) => <option key={unit}>{unit}</option>)}
                      </select>
                    </label>
                    <label>
                      Usable shelf life
                      <input min="0" type="number" value={ingredient.shelfLifeDays} onChange={(e) => updateExcessIngredient(ingredient.id, "shelfLifeDays", Number(e.target.value))} />
                    </label>
                    <label>
                      Use-by / best-before
                      <input type="date" value={ingredient.useByDate} onChange={(e) => updateExcessIngredient(ingredient.id, "useByDate", e.target.value)} />
                    </label>
                    <label>
                      Storage method
                      <input value={ingredient.storageMethod} onChange={(e) => updateExcessIngredient(ingredient.id, "storageMethod", e.target.value)} />
                    </label>
                    <label>
                      Remaining stock value
                      <input min="0" step="0.01" type="number" value={ingredient.remainingValue} onChange={(e) => updateExcessIngredient(ingredient.id, "remainingValue", Number(e.target.value))} />
                    </label>
                    <label>
                      Condition
                      <select value={ingredient.state} onChange={(e) => updateExcessIngredient(ingredient.id, "state", e.target.value)}>
                        {STOCK_STATES.map((state) => <option key={state}>{state}</option>)}
                      </select>
                    </label>
                    <label className="wide">
                      Notes
                      <input value={ingredient.notes} onChange={(e) => updateExcessIngredient(ingredient.id, "notes", e.target.value)} />
                    </label>
                    <label className="wide">
                      Optional allergen information
                      <input value={ingredient.allergenInfo} onChange={(e) => updateExcessIngredient(ingredient.id, "allergenInfo", e.target.value)} />
                    </label>
                  </div>
                </article>
              ))}
            </div>
            <div className="button-row">
              <button type="button" className="secondary-button" onClick={addExcessIngredient}>
                <Plus aria-hidden="true" /> Add excess ingredient
              </button>
              <button type="button" className="secondary-button" onClick={saveRescue}>
                <Save aria-hidden="true" /> {rescueSavedState === "saving" ? "Saving..." : rescueSavedState === "saved" ? "Saved" : "Save rescue"}
              </button>
              <button type="button" className="primary-button" onClick={runRescue}>
                Create Recipe
              </button>
            </div>
            {rescueSavedState === "error" ? <p className="error-text">Waste Rescue save failed in this browser.</p> : null}
          </section>
          </div>
        </details>

        <section className="rescue-results" id="waste-rescue-results" aria-live="polite">
          {!rescueComplete ? (
            <div className="empty-state">Enter excess ingredients or load the sample rescue to see practical suggestions.</div>
          ) : (
            <>
              <div className="status-strip strong">
                <strong>Waste Rescue</strong>
                <span>{rescueResult.completionMessage}</span>
              </div>

              <p className="warning-copy safety-warning">
                Check condition, dates, storage history, temperatures and allergens before using any stock. Never use unsafe, spoiled or expired ingredients.
              </p>

              {rescueResult.unsafeIngredients.length ? (
                <section className="panel">
                  <h3>Do not use until checked</h3>
                  <div className="rescue-warning-grid">
                    {rescueResult.unsafeIngredients.map((ingredient) => (
                      <article className="waste-card" key={ingredient.id}>
                        <header>
                          <Leaf aria-hidden="true" />
                          <strong>{ingredient.name}</strong>
                          <span>Safety uncertain</span>
                        </header>
                        <p>
                          {ingredient.availableQuantity} {ingredient.unit}, use-by/best-before {ingredient.useByDate || "not set"}.
                        </p>
                        <p>Do not use this ingredient if it is expired, spoiled or has uncertain storage history.</p>
                      </article>
                    ))}
                  </div>
                </section>
              ) : null}

              <div className="rescue-suggestions">
                {rescueResult.suggestions.length === 0 ? (
                  <div className="empty-state">No safe rescue suggestion yet. Add usable ingredients with clear shelf life and storage details.</div>
                ) : (
                  rescueResult.suggestions.slice(0, 5).map((suggestion) => (
                    <article className="panel rescue-card" key={suggestion.id}>
                      <header className="rescue-card-header">
                        <div>
                          <span className="pill">Recipe idea</span>
                          <h3>{suggestion.recipeName}</h3>
                          <p>{suggestion.recipeIdeas[0]}</p>
                        </div>
                      </header>

                      <div className="rescue-simple-grid">
                        <section className="rescue-simple-card">
                          <span>Ingredients used</span>
                          <ul className="plain-list">
                            {suggestion.ingredientsUsed.map((ingredient) => (
                              <li key={ingredient.id}>{ingredient.name}: {number(ingredient.quantityUsed)} {ingredient.unit}</li>
                            ))}
                          </ul>
                        </section>
                        <section className="rescue-simple-card">
                          <span>Portions</span>
                          <strong>{suggestion.portions}</strong>
                        </section>
                        <section className="rescue-simple-card">
                          <span>Value rescued</span>
                          <strong>{currency(suggestion.rescuedValue)}</strong>
                        </section>
                        <section className="rescue-simple-card">
                          <span>Prep time</span>
                          <strong>{suggestion.preparationTime} min</strong>
                        </section>
                      </div>

                      <details className="business-details">
                        <summary>Show method, selling tips and safety</summary>
                        <section className="cook-steps-panel">
                          <h4>Method</h4>
                          <ol className="cook-step-list">
                            {suggestion.method.map((step, stepIndex) => (
                              <li key={step}>
                                <span>{stepIndex + 1}</span>
                                <p>{step}</p>
                              </li>
                            ))}
                          </ol>
                        </section>
                        <section className="quick-service-notes">
                          <p><strong>Portion:</strong> {suggestion.portionControl}</p>
                          <p><strong>Serve:</strong> {suggestion.serviceInstructions}</p>
                          <p><strong>Store:</strong> {suggestion.storageGuidance}</p>
                        </section>
                        <section className="ready-to-sell-panel">
                          <h4>Ready to sell</h4>
                          <div className="ready-sell-grid">
                            <article>
                              <span>Menu name</span>
                              <strong>{suggestion.readyToSellTips.menuName}</strong>
                            </article>
                            <article>
                              <span>Menu description</span>
                              <p>{suggestion.readyToSellTips.menuDescription}</p>
                            </article>
                            <article>
                              <span>Tell the team</span>
                              <p>{suggestion.readyToSellTips.teamBrief}</p>
                            </article>
                          </div>
                        </section>
                        <div className="metrics rescue-metrics">
                          {metricLabel("Batch cost", currency(suggestion.estimatedBatchCost), "Rescued value plus approved extra spend.")}
                          {metricLabel("Cost per portion", currency(suggestion.costPerPortion), "Based on entered stock value.")}
                          {metricLabel("Suggested price", suggestion.suggestedSellingPrice ? currency(suggestion.suggestedSellingPrice) : "Staff meal", "At roughly 30% food cost where sold.")}
                          {metricLabel("Gross profit", currency(suggestion.estimatedTotalGrossProfit), "Estimated total if sold.")}
                        </div>
                        <div className="rescue-notes">
                          <p><strong>Other ideas:</strong> {suggestion.recipeIdeas.slice(1).join(" · ")}</p>
                          <p><strong>Stock remaining:</strong> {suggestion.remainingStock.map((ingredient) => `${ingredient.name}: ${number(ingredient.quantity)} ${ingredient.unit}`).join(", ")}</p>
                          <p><strong>Cross-use:</strong> {suggestion.crossUtilisation}</p>
                          <p><strong>Waste reduction:</strong> {suggestion.wasteReductionExplanation}</p>
                          <p><strong>Likely allergens:</strong> {suggestion.likelyAllergens.length ? suggestion.likelyAllergens.join(", ") : "No likely major UK allergens detected from the entered names."}</p>
                          <p><strong>Food-safety checks:</strong> {suggestion.foodSafetyChecks.join(" ")}</p>
                        </div>
                      </details>
                    </article>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </section>

      <section className="founder" id="founder">
        <div className="section-heading">
          <p className="eyebrow">About the Founder</p>
          <h2>Built from real kitchen experience.</h2>
        </div>
        <article className="founder-note">
          <FileText aria-hidden="true" />
          <p>
            I built this because I have lived every role in a professional kitchen. I have worked under pressure,
            worried about food costs, managed stock, dealt with waste, led teams and tried to make every customer
            happy at the same time.
          </p>
          <p>
            I do not believe AI should replace chefs. I believe it should remove unnecessary pressure so chefs can
            focus on what they do best: creating great food, leading great teams and delivering memorable hospitality.
          </p>
          <p>
            Mise AI stands beside the chef. It helps with costing, ordering, waste and everyday decisions without
            taking away creativity or killing profit.
          </p>
          <strong>We’ve got you, Chef.</strong>
        </article>
      </section>
    </main>
  );
}
