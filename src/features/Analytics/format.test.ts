import { describe, expect, it } from "vitest";
import { desyncTone, formatNumber, isValidDesync } from "./format";
import { servers } from "@/config/servers";

describe("formatNumber", () => {
  it("shows a dash for -1 (no value yet), whatever the column", () => {
    expect(formatNumber("desync", -1)).toBe("–");
    expect(formatNumber("bandwidth", -1)).toBe("–");
  });

  it.each([
    ["time", 3725, "01:02:05"],
    ["desync", 123.6, "124 ms"],
    ["loadTime", 900, "900 ms"],
    ["timeDesync", 1500, "1.50 s"],
    ["latency", 0.0425, "42.5 ms"],
    ["buffered", 12.34, "12.3 s"],
    ["bandwidth", 1_250_000, "10.0 Mbps"],
    ["totalBytes", 5 * 1048576, "5.0 MB"],
    ["totalBytes", 3 * 1073741824, "3.00 GB"],
    ["volume", 0.5, "50%"],
    ["amplitude", 3, "3.0×"],
    ["audioTrack", 1, "1"],
    ["somethingNew", 1.234, "1.23"],
  ])("%s %d → %s", (key, value, expected) => {
    expect(formatNumber(key, value)).toBe(expected);
  });

  it("shows the server's label for a source index", () => {
    expect(formatNumber("source", 0)).toBe(servers[0].label);
  });

  it("shows a dash for an unknown server index", () => {
    expect(formatNumber("source", 99)).toBe("–");
  });
});

describe("desync range", () => {
  it.each([59_999, -59_999, 0])("shows %i ms", (v) => {
    expect(isValidDesync(v)).toBe(true);
    expect(formatNumber("desync", v)).toBe(`${v} ms`);
  });

  it.each([60_000, -60_000, -502_823_873, 9_999_999])("shows a dash for %i ms", (v) => {
    expect(isValidDesync(v)).toBe(false);
    expect(formatNumber("desync", v)).toBe("–");
  });

  it("doesn't show a negative zero clock offset", () => {
    expect(formatNumber("timeDesync", -2)).toBe("0.00 s");
    expect(formatNumber("timeDesync", -4)).toBe("0.00 s");
    expect(formatNumber("timeDesync", -8250)).toBe("-8.25 s");
  });

  it("leaves the clock offset alone", () => {
    expect(formatNumber("timeDesync", 120_000)).toBe("120.00 s");
  });
});

describe("desyncTone", () => {
  it("is green under 250 ms, amber under 1 s and red beyond, either direction", () => {
    expect(desyncTone(100)).toBe("text-emerald-400");
    expect(desyncTone(-249)).toBe("text-emerald-400");
    expect(desyncTone(500)).toBe("text-amber-300");
    expect(desyncTone(-999)).toBe("text-amber-300");
    expect(desyncTone(1000)).toBe("text-red-400");
    expect(desyncTone(-5000)).toBe("text-red-400");
  });
});
