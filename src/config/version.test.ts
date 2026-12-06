import { describe, expect, it } from "vitest";
import { COMMIT, VERSION, formatVersion } from "./version";
import pkg from "../../package.json";

describe("build info", () => {
  it("comes from package.json and git", () => {
    expect(VERSION).toBe(pkg.version);
    expect(COMMIT).toMatch(/^[0-9a-f]{7,}$/);
  });
});

describe("formatVersion", () => {
  it("shows the version and commit for a release build", () => {
    expect(formatVersion({ version: "1.2.0", commit: "d03e6f9", dirty: false, dev: false })).toBe("v1.2.0 · d03e6f9");
  });

  it("marks the dev server", () => {
    expect(formatVersion({ version: "1.2.0", commit: "d03e6f9", dirty: false, dev: true })).toBe(
      "v1.2.0-dev · d03e6f9",
    );
  });

  it("marks uncommitted changes with *", () => {
    expect(formatVersion({ version: "1.2.0", commit: "d03e6f9", dirty: true, dev: true })).toBe(
      "v1.2.0-dev · d03e6f9*",
    );
  });

  it("shows just the version when built outside git", () => {
    expect(formatVersion({ version: "1.2.0", commit: "", dirty: false, dev: false })).toBe("v1.2.0");
  });
});
