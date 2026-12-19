WITH ranked AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY word_id, line_id ORDER BY created_at, id) AS keep_id
  FROM "connections"
  WHERE line_id IS NOT NULL
)
UPDATE "cards" c
SET front_connection_id = r.keep_id
FROM ranked r
WHERE c.front_connection_id = r.id
  AND r.id <> r.keep_id;

WITH ranked AS (
  SELECT id,
         FIRST_VALUE(id) OVER (PARTITION BY word_id, line_id ORDER BY created_at, id) AS keep_id
  FROM "connections"
  WHERE line_id IS NOT NULL
)
DELETE FROM "connections" c
USING ranked r
WHERE c.id = r.id
  AND r.id <> r.keep_id;

-- CreateIndex
CREATE UNIQUE INDEX "connections_word_id_line_id_key" ON "connections"("word_id", "line_id");
