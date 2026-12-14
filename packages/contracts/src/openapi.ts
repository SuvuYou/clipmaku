import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import type { RouteConfig } from "@asteasolutions/zod-to-openapi";
import type { z } from "zod";
import * as contracts from "./index.js";
import { ApiError, type RouteContract } from "./route.js";

export const OPENAPI_SERVER_URL = "http://localhost:3000";

type ObjectSchema = NonNullable<NonNullable<RouteConfig["request"]>["query"]>;

export type OpenApiDocument = ReturnType<OpenApiGeneratorV31["generateDocument"]>;

function isRoute(value: unknown): value is RouteContract {
  return typeof value === "object" && value !== null && "method" in value && "path" in value && "response" in value;
}

export function apiRoutes(): { name: string; route: RouteContract }[] {
  return Object.entries<unknown>(contracts)
    .filter((entry): entry is [string, RouteContract] => isRoute(entry[1]))
    .map(([name, route]) => ({ name, route }));
}

export function toOpenApiPath(path: string): string {
  return path.replace(/:(\w+)/g, "{$1}");
}

function tagOf(path: string): string {
  return path.split("/")[2] ?? "api";
}

function json(schema: z.ZodType) {
  return { "application/json": { schema } };
}

export function buildOpenApiDocument(): OpenApiDocument {
  const registry = new OpenAPIRegistry();
  const session = registry.registerComponent("securitySchemes", "session", {
    type: "apiKey",
    in: "cookie",
    name: "session",
  });
  const bearer = registry.registerComponent("securitySchemes", "bearer", { type: "http", scheme: "bearer" });

  for (const { name, route } of apiRoutes()) {
    registry.registerPath({
      method: route.method.toLowerCase() as RouteConfig["method"],
      path: toOpenApiPath(route.path),
      operationId: name.replace(/Route$/, ""),
      tags: [tagOf(route.path)],
      security: [{ [session.name]: [] }, { [bearer.name]: [] }],
      request: {
        ...(route.params && { params: route.params as ObjectSchema }),
        ...(route.query && { query: route.query as ObjectSchema }),
        ...(route.body && { body: { content: json(route.body) } }),
      },
      responses: {
        "2XX": { description: "Success", content: json(route.response) },
        default: { description: "Error", content: json(ApiError) },
      },
    });
  }

  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: { title: "LinguaStream API", version: "0.0.0" },
    servers: [{ url: OPENAPI_SERVER_URL }],
  });
}
