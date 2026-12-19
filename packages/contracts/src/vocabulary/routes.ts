import { z } from "zod";
import { defineRoute } from "../core/route.js";
import {
  ConnectionDeleted,
  SavedVideoWords,
  SetWordStatus,
  UpdateVocabularyWord,
  VocabularyWordDetail,
  WordConnections,
  WordDeleted,
} from "./schemas.js";

export const setWordStatusRoute = defineRoute({
  method: "PUT",
  path: "/api/vocabulary/status",
  body: SetWordStatus,
  response: SetWordStatus,
});

const wordParams = z.object({ wordId: z.uuid() });

export const getVocabularyWordRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  response: VocabularyWordDetail,
});

export const updateVocabularyWordRoute = defineRoute({
  method: "PATCH",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  body: UpdateVocabularyWord,
  response: VocabularyWordDetail,
});

export const getWordConnectionsRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words/:wordId/connections",
  params: wordParams,
  query: z.object({ page: z.coerce.number().int().nonnegative().default(0) }),
  response: WordConnections,
});

export const deleteConnectionRoute = defineRoute({
  method: "DELETE",
  path: "/api/vocabulary/words/:wordId/connections/:connectionId",
  params: z.object({ wordId: z.uuid(), connectionId: z.uuid() }),
  response: ConnectionDeleted,
});

export const deleteVocabularyWordRoute = defineRoute({
  method: "DELETE",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  response: WordDeleted,
});

export const getSavedWordsRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/saved-words",
  params: z.object({ videoId: z.uuid() }),
  response: SavedVideoWords,
});
