import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { API_DOCS_PATH, apiDocsEnabled, mountApiDocs } from "./api-docs";

describe("apiDocsEnabled", () => {
  it("is on only when API_DOCS=true outside production", () => {
    expect(apiDocsEnabled({ API_DOCS: "true", NODE_ENV: "development" })).toBe(
      true,
    );
    expect(apiDocsEnabled({ API_DOCS: "true" })).toBe(true);
    expect(apiDocsEnabled({ API_DOCS: "true", NODE_ENV: "production" })).toBe(
      false,
    );
    expect(apiDocsEnabled({ NODE_ENV: "development" })).toBe(false);
  });
});

describe("mountApiDocs", () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({}).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    mountApiDocs(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves Swagger UI with the document built from the contracts", async () => {
    const page = await request(app.getHttpServer()).get(`${API_DOCS_PATH}/`);
    expect(page.status).toBe(200);
    expect(page.text).toContain("swagger-ui");

    const init = await request(app.getHttpServer()).get(
      `${API_DOCS_PATH}/swagger-ui-init.js`,
    );
    expect(init.status).toBe(200);
    expect(init.text).toContain("LinguaStream API");
  });
});
