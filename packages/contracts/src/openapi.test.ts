import { describe, expect, it } from "vitest";
import { apiRoutes, buildOpenApiDocument, toOpenApiPath } from "./openapi.js";

const document = buildOpenApiDocument();

const operations = Object.values(document.paths ?? {}).flatMap((path) => Object.values(path));

describe("OpenAPI document", () => {
  it("turns :params into {params}", () => {
    expect(toOpenApiPath("/api/videos/:videoId/lines/:index")).toBe("/api/videos/{videoId}/lines/{index}");
  });

  it("describes every route contract once, named after its export", () => {
    const names = apiRoutes().map(({ name }) => name.replace(/Route$/, ""));
    const ids = operations.map((operation) => operation.operationId);
    expect(names.length).toBeGreaterThan(0);
    expect(ids.sort()).toEqual(names.sort());
  });
});
