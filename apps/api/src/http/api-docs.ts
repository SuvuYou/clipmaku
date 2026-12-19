import { buildOpenApiDocument } from "@linguastream/contracts/openapi";
import type { NestExpressApplication } from "@nestjs/platform-express";
import swaggerUi from "swagger-ui-express";

export const API_DOCS_PATH = "/api/docs";

export function apiDocsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.API_DOCS === "true" && env.NODE_ENV !== "production";
}

export function mountApiDocs(app: NestExpressApplication): void {
  app.use(
    API_DOCS_PATH,
    swaggerUi.serve,
    swaggerUi.setup(buildOpenApiDocument()),
  );
}
