import { describe, expect, it, vi } from "vitest";
import {
  translationInstruction,
  translationMessage,
} from "../../ai/prompts/translation";
import { geminiTranslator, type TextGenerator } from "./gemini-translator";
import { GeminiCallError } from "../../ai/gemini.client";
import { TranslationAnswerError, TranslationProviderError } from "./translate";

const MODEL = "gemini-3.1-flash-lite";

const request = {
  lines: ["und dann sind wir", "zum Hafen gegangen."],
  before: ["Am Morgen war es kalt."],
  after: [],
  sourceLanguage: "de",
  targetLanguage: "uk",
};

describe("geminiTranslator", () => {
  it("calls Gemini with JSON output at temperature 0 and returns the call's cost", async () => {
    const generateWith = vi.fn<TextGenerator["generateWith"]>(
      async (_model, _prompt, options) => {
        options.onCost(120);
        options.onCost(30);
        return '["а потім ми", "пішли до гавані."]';
      },
    );
    const answer = await geminiTranslator({ generateWith }, MODEL)(request);

    expect(answer).toEqual({
      translations: ["а потім ми", "пішли до гавані."],
      costMicroUsd: 150,
    });
    expect(generateWith).toHaveBeenCalledWith(
      MODEL,
      translationMessage(request),
      {
        systemInstruction: translationInstruction("de", "uk"),
        temperature: 0,
        responseMimeType: "application/json",
        onCost: expect.any(Function),
      },
    );
  });

  it("calls the engine's own model, and passes a rate limit on", async () => {
    const generateWith = vi.fn<TextGenerator["generateWith"]>(
      async () => '["a", "b"]',
    );
    await geminiTranslator({ generateWith }, "gemini-3.5-flash")(request);
    expect(generateWith.mock.calls[0]![0]).toBe("gemini-3.5-flash");
    const limited = geminiTranslator(
      {
        generateWith: vi.fn<TextGenerator["generateWith"]>(async () =>
          Promise.reject(
            new GeminiCallError("gemini-3.5-flash", 429, true, true),
          ),
        ),
      },
      MODEL,
    );
    await expect(limited(request)).rejects.toMatchObject({
      retryable: true,
      limited: true,
    });
  });

  it("reports an answer with the wrong number of lines", async () => {
    const generateWith = vi.fn<TextGenerator["generateWith"]>(
      async () => '["nur eins"]',
    );
    await expect(
      geminiTranslator({ generateWith }, MODEL)(request),
    ).rejects.toEqual(new TranslationAnswerError(2, 1));
  });

  it("turns a Gemini failure into a provider error that says whether to try again", async () => {
    const failing = (error: unknown) =>
      geminiTranslator(
        {
          generateWith: vi.fn<TextGenerator["generateWith"]>(async () =>
            Promise.reject(error),
          ),
        },
        MODEL,
      )(request);
    await expect(
      failing(new GeminiCallError("gemini-3.5-flash", 503, true)),
    ).rejects.toEqual(
      new TranslationProviderError("gemini-3.5-flash 503", true),
    );
    await expect(
      failing(new GeminiCallError("gemini-3.1-flash-lite", null, false)),
    ).rejects.toMatchObject({
      reason: "gemini-3.1-flash-lite error",
      retryable: false,
    });
    await expect(failing(new TypeError("x"))).rejects.toMatchObject({
      reason: "TypeError",
      retryable: true,
    });
  });
});
