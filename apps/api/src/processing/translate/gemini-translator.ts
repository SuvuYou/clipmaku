import {
  parseTranslations,
  translationInstruction,
  translationMessage,
} from "../../ai/prompts/translation";
import { GeminiCallError, type GenerateOptions } from "../../ai/gemini.client";
import type { ModelName } from "../../ai/models";
import { TranslationProviderError, type Translator } from "./translate";

export interface TextGenerator {
  generateWith(
    model: ModelName,
    prompt: string,
    options: Required<GenerateOptions>,
  ): Promise<string>;
}

export function geminiTranslator(
  gemini: TextGenerator,
  model: ModelName,
): Translator {
  return async (request) => {
    let costMicroUsd = 0;
    let answer: string;
    try {
      answer = await gemini.generateWith(model, translationMessage(request), {
        systemInstruction: translationInstruction(
          request.sourceLanguage,
          request.targetLanguage,
        ),
        temperature: 0,
        responseMimeType: "application/json",
        onCost: (cost) => {
          costMicroUsd += cost;
        },
      });
    } catch (err) {
      if (err instanceof GeminiCallError)
        throw new TranslationProviderError(
          `${err.model} ${err.status ?? "error"}`,
          err.retryable,
          err.limited,
        );
      throw new TranslationProviderError(
        err instanceof Error ? err.name : "unknown",
        true,
      );
    }
    return {
      translations: parseTranslations(answer, request.lines.length),
      costMicroUsd,
    };
  };
}
