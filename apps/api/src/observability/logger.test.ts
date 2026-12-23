import { appLogger } from "./logger";

describe("appLogger", () => {
  afterEach(() => vi.restoreAllMocks());

  it("writes one JSON object per line in production", () => {
    const write = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    appLogger({ NODE_ENV: "production" }).log("Worker started", "Worker");
    const line = String(write.mock.calls[0]![0]);
    expect(JSON.parse(line)).toMatchObject({
      level: "log",
      message: "Worker started",
      context: "Worker",
    });
  });

  it("keeps readable text in development", () => {
    const write = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    appLogger({ NODE_ENV: "development" }).log("Worker started", "Worker");
    expect(() => JSON.parse(String(write.mock.calls[0]![0]))).toThrow();
  });
});
