import { z } from "zod";
import { defineRoute } from "../core/route.js";
import { WordSource, WordStatus } from "../dictionary/schemas.js";

export const PackWord = z.object({
  lemma: z.string(),
  count: z.number().int().positive(),
  pos: z.string().nullable(),
  gender: z.string().nullable(),
  plural: z.string().nullable(),
  flags: z.array(z.string()),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  source: WordSource.nullable(),
  rank: z.number().int().positive().nullable(),
  parts: z.array(z.string()),
  status: WordStatus,
  own_translation: z.string().nullable(),
});

export type PackWord = z.infer<typeof PackWord>;

export const WordPack = z.object({
  video_id: z.uuid(),
  language: z.string(),
  native_language: z.string(),
  words: z.array(PackWord),
});

export type WordPack = z.infer<typeof WordPack>;

export const getWordPackRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/words",
  params: z.object({ videoId: z.uuid() }),
  response: WordPack,
});
