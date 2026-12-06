/**
 * Radarr hands out TMDB image links at full resolution (`/t/p/original/`, often 2000×3000 and 500 KB+).
 * Swap in one of TMDB's ready-made smaller sizes; links that aren't TMDB's are returned unchanged.
 */
export type TmdbSize = "w154" | "w342" | "w500" | "w780" | "w1280";

export const tmdbImage = (url: string | undefined, size: TmdbSize) =>
  url?.replace(/(image\.tmdb\.org\/t\/p\/)original\//, `$1${size}/`);
