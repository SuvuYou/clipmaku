import type { INestApplication } from "@nestjs/common";
import {
  MAX_TRACK_CHARS,
  MAX_TRANSCRIPT_CHARS,
  addTranscriptRoute,
  createCaptureRoute,
} from "@linguastream/contracts";
import request from "supertest";
import { createTestApp } from "../test/auth-fakes";

const video = { youtube_video_id: "dQw4w9WgXcQ", title: "Ein Video" };

function postJson(app: INestApplication, path: string, body: string) {
  return request(app.getHttpServer())
    .post(path)
    .set("Content-Type", "application/json")
    .send(body);
}

describe("body limits follow the contracts", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("parses a pasted transcript at the contract's maximum, in umlauts", async () => {
    const body = JSON.stringify({
      video,
      text: "ä".repeat(MAX_TRANSCRIPT_CHARS),
    });
    const res = await postJson(app, addTranscriptRoute.path, body);
    expect(res.status).toBe(401);
  });

  it("parses a capture at the contract's maximum, in umlauts", async () => {
    const body = JSON.stringify({
      video,
      track: {
        language: "de",
        kind: "asr",
        raw_json3: "ä".repeat(MAX_TRACK_CHARS),
      },
    });
    const res = await postJson(app, createCaptureRoute.path, body);
    expect(res.status).toBe(401);
  });

  it("still refuses a transcript far beyond the maximum", async () => {
    const body = JSON.stringify({
      video,
      text: "ä".repeat(MAX_TRANSCRIPT_CHARS * 2),
    });
    const res = await postJson(app, addTranscriptRoute.path, body);
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: "Request body too large" });
  });

  it("answers broken JSON without echoing what was sent", async () => {
    const res = await postJson(app, addTranscriptRoute.path, "geheim");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid JSON" });
    expect(res.text).not.toContain("geheim");
  });
});
