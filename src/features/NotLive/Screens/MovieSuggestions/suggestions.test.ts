import { describe, expect, it } from "vitest";
import { backdropUrl, formatRuntime, reason, scores, shuffledOrder } from "./suggestions";

const movie = (over: Partial<Movie> = {}): Movie =>
  ({
    title: "Film",
    images: [],
    genres: [],
    ratings: {},
    isTrending: false,
    isPopular: false,
    isRecommendation: false,
    ...over,
  }) as unknown as Movie;

describe("formatRuntime", () => {
  it("formats hours and minutes", () => {
    expect(formatRuntime(139)).toBe("2h 19m");
    expect(formatRuntime(120)).toBe("2h 00m");
    expect(formatRuntime(45)).toBe("45m");
  });

  it("hides unknown runtimes", () => {
    expect(formatRuntime(0)).toBeUndefined();
    expect(formatRuntime(undefined)).toBeUndefined();
  });
});

describe("scores", () => {
  it("lists IMDb, Rotten Tomatoes and Metacritic when present", () => {
    const m = movie({
      ratings: {
        imdb: { value: 8.34, votes: 1, type: "user" },
        rottenTomatoes: { value: 91, votes: 1, type: "user" },
        metacritic: { value: 75, votes: 1, type: "user" },
        tmdb: { value: 8.4, votes: 1, type: "user" },
      } as Movie["ratings"],
    });
    expect(scores(m)).toEqual([
      { label: "IMDb", value: "8.3" },
      { label: "RT", value: "91%" },
      { label: "Meta", value: "75" },
    ]);
  });

  it("falls back to TMDB, and skips zero scores", () => {
    const m = movie({
      ratings: {
        imdb: { value: 0, votes: 0, type: "user" },
        tmdb: { value: 6.5, votes: 1, type: "user" },
      } as Movie["ratings"],
    });
    expect(scores(m)).toEqual([{ label: "TMDB", value: "6.5" }]);
  });
});

describe("reason", () => {
  it("prefers trending, then popular, then recommended", () => {
    expect(reason(movie({ isTrending: true, isPopular: true }))).toBe("Trending");
    expect(reason(movie({ isPopular: true, isRecommendation: true }))).toBe("Popular");
    expect(reason(movie({ isRecommendation: true }))).toBe("Recommended");
    expect(reason(movie())).toBe("Suggestion");
  });
});

describe("backdropUrl", () => {
  it("uses the fanart at w1280", () => {
    const m = movie({
      images: [
        { coverType: "poster", remoteUrl: "https://image.tmdb.org/t/p/original/p.jpg" },
        { coverType: "fanart", remoteUrl: "https://image.tmdb.org/t/p/original/f.jpg" },
      ],
    });
    expect(backdropUrl(m)).toBe("https://image.tmdb.org/t/p/w1280/f.jpg");
    expect(backdropUrl(movie())).toBeUndefined();
  });
});

describe("shuffledOrder", () => {
  it("contains every index exactly once", () => {
    const order = shuffledOrder(50);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
  });

  it("handles empty and single lists", () => {
    expect(shuffledOrder(0)).toEqual([]);
    expect(shuffledOrder(1)).toEqual([0]);
  });
});
