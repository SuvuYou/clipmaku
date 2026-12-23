import {
  ANALYSIS_MODELS,
  MODEL_PRICES_MICRO_USD_PER_TOKEN,
  TRANSLATION_MODELS,
  UnknownModelError,
  costMicroUsd,
  isKnownModel,
} from "./models";

describe("model registry", () => {
  it("has a price for every model in both orders", () => {
    for (const model of [...TRANSLATION_MODELS, ...ANALYSIS_MODELS])
      expect(MODEL_PRICES_MICRO_USD_PER_TOKEN).toHaveProperty(model);
  });

  it("knows only the registered models", () => {
    expect(isKnownModel("gemini-3.5-flash")).toBe(true);
    expect(isKnownModel("gpt-5")).toBe(false);
    expect(isKnownModel("toString")).toBe(false);
  });

  it("prices calls per model in micro-dollars, rounding up", () => {
    expect(costMicroUsd("gemini-3.1-flash-lite", 1_000_000, 1_000_000)).toBe(
      1_750_000,
    );
    expect(costMicroUsd("gemini-3.1-flash-lite", 1, 0)).toBe(1);
  });

  it("refuses to price a model that isn't registered", () => {
    expect(() => costMicroUsd("unknown-model", 1000, 0)).toThrow(
      UnknownModelError,
    );
  });
});
