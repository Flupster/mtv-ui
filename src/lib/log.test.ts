import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "./log";

afterEach(() => vi.restoreAllMocks());

describe("logger", () => {
  it.each(["debug", "info", "warn", "error"] as const)("prefixes %s with the area's badge", (level) => {
    const spy = vi.spyOn(console, level).mockImplementation(() => {});
    logger("sync")[level]("Desynced, catching up", { desync: 1240 });
    expect(spy).toHaveBeenCalledWith("%cSync", expect.stringContaining("background:#34d399"), "Desynced, catching up", {
      desync: 1240,
    });
  });
});
