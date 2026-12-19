import { z } from "zod";
import { WordStatus } from "../dictionary/schemas.js";
import { TextRange } from "../search/search.js";

export const NOTEBOOK_PAGE_SIZE = 25;

export const NOTEBOOK_QUERY_MAX = 100;

export const NotebookSort = z.enum(["newest", "frequent", "az"]);

export const GrammarPos = z.enum(["noun", "verb", "adj", "adv", "other"]);

export type GrammarPos = z.infer<typeof GrammarPos>;

export const VerbFeature = z.enum(["separable", "reflexive", "sein"]);

export type VerbFeature = z.infer<typeof VerbFeature>;

export type NotebookSort = z.infer<typeof NotebookSort>;

export const NotebookListRef = z.object({
  id: z.uuid(),
  name: z.string(),
  icon: z.string().nullable(),
  color: z.string().nullable(),
});

export type NotebookListRef = z.infer<typeof NotebookListRef>;

export const NotebookWord = z.object({
  word_id: z.uuid(),
  lemma: z.string(),
  status: WordStatus,
  pos: z.string().nullable(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  gloss_own: z.boolean(),
  rank: z.number().int().positive().nullable(),
  added_at: z.iso.datetime(),
  connections: z.number().int().nonnegative(),
  latest: z
    .object({
      id: z.uuid(),
      video_id: z.uuid().nullable(),
      youtube_video_id: z.string(),
      video_title: z.string(),
      start_ms: z.number().int().nonnegative(),
      sentence: z.string(),
      marks: z.array(TextRange),
    })
    .nullable(),
  lists: z.array(NotebookListRef),
});

export type NotebookWord = z.infer<typeof NotebookWord>;

export const NotebookCounts = z.object({
  all: z.number().int().nonnegative(),
  unknown: z.number().int().nonnegative(),
  learning: z.number().int().nonnegative(),
  known: z.number().int().nonnegative(),
  ignored: z.number().int().nonnegative(),
});

export type NotebookCounts = z.infer<typeof NotebookCounts>;

export const NotebookPage = z.object({
  items: z.array(NotebookWord),
  page: z.number().int().nonnegative(),
  page_size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  counts: NotebookCounts,
  vocabulary_total: z.number().int().nonnegative(),
  video: z
    .object({
      id: z.uuid(),
      title: z.string(),
      youtube_video_id: z.string(),
      channel_name: z.string().nullable(),
    })
    .nullable(),
  lists: z.array(
    NotebookListRef.extend({ count: z.number().int().nonnegative() }),
  ),
});

export type NotebookPage = z.infer<typeof NotebookPage>;

export const BULK_WORDS_MAX = 500;

export const ANKI_EXPORT_FILENAME = "linguastream-anki.txt";

export const BulkWordAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_status"), status: WordStatus }),
  z.object({ type: z.literal("add_to_list"), list_id: z.uuid() }),
  z.object({ type: z.literal("remove_from_list"), list_id: z.uuid() }),
  z.object({ type: z.literal("delete") }),
]);

export type BulkWordAction = z.infer<typeof BulkWordAction>;

export const BulkWordsResult = z.object({
  action: z.enum(["set_status", "add_to_list", "remove_from_list", "delete"]),
  affected: z.number().int().nonnegative(),
});

export type BulkWordsResult = z.infer<typeof BulkWordsResult>;
