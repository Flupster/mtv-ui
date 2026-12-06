import { tmdbImage } from "./tmdbImage";

/** How long each suggestion stays up before the next one. */
export const SLIDE_MS = 12_000;

/** The wide backdrop ("fanart") for the page background, if Radarr has one. */
export const backdropUrl = (movie: Movie) =>
  tmdbImage(movie.images.find((image) => image.coverType === "fanart")?.remoteUrl, "w1280");

/** The poster, big enough to fill a phone held upright, where a wide backdrop would be cropped to a sliver. */
export const portraitBackdropUrl = (movie: Movie) => tmdbImage(movie.remotePoster, "w780");

/** Matches screens taller than wide: those get the poster as the background. */
export const PORTRAIT = "(orientation: portrait)";

/** 139 → "2h 19m", 45 → "45m"; nothing for an unknown runtime. */
export const formatRuntime = (minutes: number | undefined) => {
  if (!minutes || minutes <= 0) return undefined;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m.toString().padStart(2, "0")}m` : `${m}m`;
};

export type Score = { label: string; value: string };

/** The scores worth showing, best known first: IMDb, Rotten Tomatoes, Metacritic, then TMDB as a fallback. */
export const scores = (movie: Movie): Score[] => {
  const r = movie.ratings ?? {};
  const out: Score[] = [];
  if (r.imdb?.value) out.push({ label: "IMDb", value: r.imdb.value.toFixed(1) });
  if (r.rottenTomatoes?.value) out.push({ label: "RT", value: `${Math.round(r.rottenTomatoes.value)}%` });
  if (r.metacritic?.value) out.push({ label: "Meta", value: `${Math.round(r.metacritic.value)}` });
  if (!out.length && r.tmdb?.value) out.push({ label: "TMDB", value: r.tmdb.value.toFixed(1) });
  return out;
};

/** Why Radarr suggested it, as a short tag. */
export const reason = (movie: Movie) => {
  if (movie.isTrending) return "Trending";
  if (movie.isPopular) return "Popular";
  if (movie.isRecommendation) return "Recommended";
  return "Suggestion";
};

/** A shuffled play order (0..n-1), so every suggestion comes up once before any repeats. */
export const shuffledOrder = (n: number, random = Math.random) => {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};

/** Load and decode an image before showing it, so the crossfade never fades into a half-drawn picture. */
export const preload = (url: string | undefined, timeoutMs = 4000) =>
  new Promise<void>((resolve) => {
    if (!url) return resolve();
    const img = new Image();
    const done = () => resolve();
    const timer = setTimeout(done, timeoutMs);
    img.onload = img.onerror = () => {
      clearTimeout(timer);
      done();
    };
    img.src = url;
  });
