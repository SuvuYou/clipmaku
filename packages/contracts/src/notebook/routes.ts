import { z } from "zod";
import { defineRoute } from "../core/route.js";
import { WordStatus } from "../dictionary/schemas.js";
import { GrammarGender } from "../grammar/grammar.js";
import {
  BULK_WORDS_MAX,
  BulkWordAction,
  BulkWordsResult,
  GrammarPos,
  NOTEBOOK_QUERY_MAX,
  NotebookPage,
  NotebookSort,
  VerbFeature,
} from "./schemas.js";

export const listVocabularyRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words",
  query: z
    .object({
      status: WordStatus.optional(),
      video: z.uuid().optional(),
      list: z.uuid().optional(),
      saved: z.enum(["yes", "no"]).optional(),
      q: z.string().trim().max(NOTEBOOK_QUERY_MAX).optional(),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      pos: GrammarPos.optional(),
      gender: GrammarGender.optional(),
      verb: VerbFeature.optional(),
      sort: NotebookSort.default("newest"),
      page: z.coerce.number().int().nonnegative().default(0),
    })
    .refine((query) => !query.from || !query.to || query.from <= query.to, {
      message: "from is after to",
    }),
  response: NotebookPage,
});

const WordIds = z
  .array(z.uuid())
  .min(1)
  .max(BULK_WORDS_MAX)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Word ids repeat",
  });

export const bulkWordsRoute = defineRoute({
  method: "POST",
  path: "/api/vocabulary/words/bulk",
  body: z.object({ word_ids: WordIds, action: BulkWordAction }),
  response: BulkWordsResult,
});

export const exportWordsRoute = defineRoute({
  method: "POST",
  path: "/api/vocabulary/words/export",
  body: z.object({ word_ids: WordIds }),
  response: z.string(),
});
