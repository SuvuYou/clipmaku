import { DbShutdown } from "./db-shutdown";

const disconnect = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("@linguastream/db", () => ({ db: { $disconnect: disconnect } }));

describe("DbShutdown", () => {
  it("closes the database pool when the app shuts down", async () => {
    await new DbShutdown().onApplicationShutdown();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
