import {
  TranslationAnswerError,
  TranslationProviderError,
  type TranslationRequest,
  type Translator,
} from "./translate";

export const ENGINE_COOLDOWN_MS = 10 * 60 * 1000;

export interface TranslationEngine {
  name: string;
  translate: Translator;
}

export interface FallbackOptions {
  cooldownMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

function reasonOf(err: unknown) {
  if (err instanceof TranslationProviderError) return err.reason;
  if (err instanceof TranslationAnswerError)
    return `answer had ${err.received ?? "no"} of ${err.expected} lines`;
  return err instanceof Error ? err.name : typeof err;
}

export function fallbackTranslator(
  engines: readonly TranslationEngine[],
  options: FallbackOptions = {},
): Translator {
  const cooldownMs = options.cooldownMs ?? ENGINE_COOLDOWN_MS;
  const now = options.now ?? Date.now;
  const log = options.log ?? (() => {});
  const coolingUntil = new Map<string, number>();

  return async (request: TranslationRequest) => {
    const ready = engines.filter(
      (engine) => (coolingUntil.get(engine.name) ?? 0) <= now(),
    );

    const order = ready.length ? ready : engines;
    let providerError: TranslationProviderError | null = null;
    let anyRetryable = false;
    let wrong: TranslationAnswerError | null = null;

    for (const engine of order) {
      let attempt: TranslationRequest = request;

      for (let tries = 0; tries < 2; tries++) {
        try {
          return await engine.translate(attempt);
        } catch (err) {
          log(`translation engine ${engine.name} failed (${reasonOf(err)})`);
          if (err instanceof TranslationAnswerError) {
            wrong = err;
            attempt = { ...request, wrongAnswer: { received: err.received } };
            continue;
          }

          if (err instanceof TranslationProviderError) {
            providerError = err;
            anyRetryable ||= err.retryable;
            if (err.limited) coolingUntil.set(engine.name, now() + cooldownMs);
            break;
          }

          throw err;
        }
      }
    }

    if (wrong && !providerError)
      throw new TranslationAnswerError(wrong.expected, wrong.received, true);

    if (providerError)
      throw new TranslationProviderError(
        providerError.reason,
        anyRetryable,
        providerError.limited,
      );

    throw new TranslationProviderError("no translation engine", false);
  };
}
