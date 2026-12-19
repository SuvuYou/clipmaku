import { z } from "zod";
import { defineRoute } from "../core/route.js";
import {
  SavedWord,
  SenseRef,
  SetWordSense,
  WORD_LEMMA_MAX,
  WordEtymology,
  WordLookup,
  WordRelations,
  WordSense,
  WordUsage,
  WordUses,
} from "./schemas.js";

export const getWordUsesRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/words/:lemma/uses",
  params: z.object({
    videoId: z.uuid(),
    lemma: z.string().trim().min(1).max(WORD_LEMMA_MAX),
  }),
  response: WordUses,
});

export const lookupWordRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/lines/:index/words/:i",
  params: z.object({
    videoId: z.uuid(),
    index: z.coerce.number().int().nonnegative(),
    i: z.coerce.number().int().nonnegative(),
  }),
  response: WordLookup,
});

export const saveWordRoute = defineRoute({
  method: "POST",
  path: "/api/videos/:videoId/lines/:index/words/:i/save",
  params: lookupWordRoute.params,
  response: SavedWord,
});

export const getWordSenseRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/lines/:index/words/:i/sense",
  params: lookupWordRoute.params,
  response: WordSense,
});

export const setWordSenseRoute = defineRoute({
  method: "PUT",
  path: "/api/videos/:videoId/lines/:index/words/:i/sense",
  params: lookupWordRoute.params,
  body: SetWordSense,
  response: WordSense,
});

const dictionaryParams = z.object({
  language: z.string().min(2).max(16),
  lemma: z.string().trim().min(1).max(WORD_LEMMA_MAX),
});

export const getWordRelationsRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/related",
  params: dictionaryParams,
  response: WordRelations,
});

export const getWordEtymologyRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/etymology",
  params: dictionaryParams,
  response: WordEtymology,
});

export const getWordUsageRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/usage",
  params: dictionaryParams,
  query: SenseRef.extend({
    sense_index: z.coerce.number().int().nonnegative().max(500),
  }),
  response: WordUsage,
});
