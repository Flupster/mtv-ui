import { describe, expect, it } from "vitest";
import { tmdbImage } from "./tmdbImage";

describe("tmdbImage", () => {
  it("swaps the full-size TMDB image for a smaller one", () => {
    expect(tmdbImage("https://image.tmdb.org/t/p/original/abc.jpg", "w780")).toBe(
      "https://image.tmdb.org/t/p/w780/abc.jpg",
    );
  });

  it("leaves other sizes and other hosts alone", () => {
    expect(tmdbImage("https://image.tmdb.org/t/p/w154/abc.jpg", "w780")).toBe(
      "https://image.tmdb.org/t/p/w154/abc.jpg",
    );
    expect(tmdbImage("https://example.com/original/abc.jpg", "w780")).toBe("https://example.com/original/abc.jpg");
  });

  it("passes a missing link through", () => {
    expect(tmdbImage(undefined, "w780")).toBeUndefined();
  });
});
