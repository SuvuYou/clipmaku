import { trustProxySetting } from "./configure-app";

describe("trustProxySetting", () => {
  it("trusts only the local Next.js proxy unless told otherwise", () => {
    expect(trustProxySetting(undefined)).toBe("loopback");
    expect(trustProxySetting(" ")).toBe("loopback");
  });

  it("takes a list of addresses or presets, or a hop count", () => {
    expect(trustProxySetting("uniquelocal")).toBe("uniquelocal");
    expect(trustProxySetting("loopback, 10.0.0.0/8")).toBe(
      "loopback, 10.0.0.0/8",
    );
    expect(trustProxySetting("1")).toBe(1);
  });
});
