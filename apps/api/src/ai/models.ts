export interface ModelPrice {
  input: number;
  output: number;
}

export const MODEL_PRICES_MICRO_USD_PER_TOKEN = {
  "gemini-3.1-flash-lite": { input: 0.25, output: 1.5 },
  "gemini-3.5-flash": { input: 0.5, output: 3 },
} as const satisfies Record<string, ModelPrice>;

export type ModelName = keyof typeof MODEL_PRICES_MICRO_USD_PER_TOKEN;

export const TRANSLATION_MODELS: readonly ModelName[] = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
];

export const ANALYSIS_MODELS: readonly ModelName[] = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
];

export class UnknownModelError extends Error {
  constructor(readonly model: string) {
    super(`Model "${model}" is not in the model registry (ai/models.ts)`);
    this.name = "UnknownModelError";
  }
}

export function isKnownModel(model: string): model is ModelName {
  return Object.hasOwn(MODEL_PRICES_MICRO_USD_PER_TOKEN, model);
}

export function costMicroUsd(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  if (!isKnownModel(model)) throw new UnknownModelError(model);

  const price = MODEL_PRICES_MICRO_USD_PER_TOKEN[model];

  return Math.ceil(inputTokens * price.input + outputTokens * price.output);
}
