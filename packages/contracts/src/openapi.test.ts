import { describe, expect, it } from "vitest";
import { apiRoutes, buildOpenApiDocument, toOpenApiPath } from "./openapi.js";

const document = buildOpenApiDocument();

const operations = Object.values(document.paths ?? {}).flatMap((path) =>
  Object.values(path),
);

describe("OpenAPI document", () => {
  it("turns :params into {params}", () => {
    expect(toOpenApiPath("/api/videos/:videoId/lines/:index")).toBe(
      "/api/videos/{videoId}/lines/{index}",
    );
  });

  it("describes every route contract once, named after its export", () => {
    const names = apiRoutes().map(({ name }) => name.replace(/Route$/, ""));
    const ids = operations.map((operation) => operation.operationId);
    expect(names.length).toBeGreaterThan(0);
    expect(ids.sort()).toEqual(names.sort());
  });

  it("marks path params and required coerced query params as required, and never as nullable", () => {
    const parameters = operations
      .flatMap((operation) => operation.parameters ?? [])
      .filter((p) => "in" in p);
    const lookup =
      document.paths?.["/api/videos/{videoId}/lines/{index}/words/{i}"]?.get
        ?.parameters ?? [];
    const usage =
      document.paths?.["/api/dictionary/{language}/{lemma}/usage"]?.get
        ?.parameters ?? [];
    const videos = document.paths?.["/api/videos"]?.get?.parameters ?? [];
    const requiredOf = (list: typeof parameters, name: string) =>
      list.find((p) => "name" in p && p.name === name && "required" in p)
        ?.required;

    expect(
      parameters
        .filter((p) => p.in === "path")
        .every((p) => p.required === true),
    ).toBe(true);
    expect(requiredOf(lookup, "index")).toBe(true);
    expect(requiredOf(lookup, "i")).toBe(true);
    expect(requiredOf(usage, "sense_index")).toBe(true);
    expect(requiredOf(videos, "page")).toBe(false);
    expect(JSON.stringify(parameters)).not.toContain('"null"');
  });
});
