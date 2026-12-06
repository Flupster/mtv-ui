import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react";
import { BUTTON, BUTTON_PRIMARY, LABEL } from "@/components/ui/styles";
import { logger } from "@/lib/log";
import TmdbPoster from "./TmdbPoster";
import { tmdbImage } from "./tmdbImage";
import {
  PORTRAIT,
  SLIDE_MS,
  backdropUrl,
  formatRuntime,
  portraitBackdropUrl,
  preload,
  reason,
  scores,
  shuffledOrder,
} from "./suggestions";

const log = logger("suggestions");

const UP_NEXT = 5;

/** How far a finger has to travel sideways to count as a swipe to the next or previous film. */
const SWIPE_PX = 50;

/** Film grain over the backdrop, so the dark gradients don't band. */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const fetchSuggestions = async () => {
  try {
    const res = await fetch(`https://minusten.tv/api/radarr/moviesuggestions`);
    if (!res.ok) {
      log.error("Couldn't load suggestions", { status: res.status, message: await res.text() });
      return [];
    }
    return (await res.json()) as Movie[];
  } catch (e) {
    log.error("Couldn't load suggestions", e);
    return [];
  }
};

/** Fades and lifts in when its suggestion appears; `step` staggers the pieces one after another. */
const Rise = ({ step, className = "", children }: { step: number; className?: string; children: ReactNode }) => (
  <div className={`animate-rise ${className}`} style={{ animationDelay: `${150 + step * 90}ms` }}>
    {children}
  </div>
);

const Dot = () => <span className="text-white/25">•</span>;

/**
 * What's on while nothing is playing: films from Radarr's suggestions, one at a time, over their own backdrop.
 * Advances every few seconds; hovering the details or the queue holds the current one.
 */
function MovieSuggestor() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [order, setOrder] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  // The backdrops on screen: the previous one stays underneath while the new one fades in over it.
  const [layers, setLayers] = useState<{ movie: Movie; id: number }[]>([]);
  const [hovering, setHovering] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  // Bumped by every navigation, so only the newest one lands if several are still loading.
  const request = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    void fetchSuggestions().then((list) => {
      if (!list.length) return;
      const shuffled = shuffledOrder(list.length);
      setMovies(list);
      setOrder(shuffled);
      setLayers([{ movie: list[shuffled[0]], id: 0 }]);
      log.debug("Loaded suggestions", { count: list.length, first: list[shuffled[0]].title });
    });
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const at = useCallback((p: number) => movies[order[(p + order.length) % order.length]], [movies, order]);

  const go = useCallback(
    async (target: number) => {
      if (!order.length) return;
      const next = (target + order.length) % order.length;
      const movie = at(next);
      const token = ++request.current;
      const background = matchMedia(PORTRAIT).matches ? portraitBackdropUrl(movie) : backdropUrl(movie);
      await Promise.all([preload(background), preload(tmdbImage(movie.remotePoster, "w500"))]);
      if (token !== request.current) return;
      log.debug("Next suggestion", movie.title);
      setPos(next);
      setLayers((current) => [...current.slice(-1), { movie, id: token }]);
    },
    [at, order.length],
  );

  const movie = order.length ? at(pos) : undefined;
  if (!movie) return <div className="h-dvh w-screen bg-black" />;

  const paused = hovering || hidden;
  const runtime = formatRuntime(movie.runtime);
  const movieScores = scores(movie);
  const upNext = Array.from({ length: Math.min(UP_NEXT, order.length - 1) }, (_, i) => pos + 1 + i);
  const hold = { onMouseEnter: () => setHovering(true), onMouseLeave: () => setHovering(false) };

  // Swipe sideways for the next or previous film; mostly-vertical drags are left alone.
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(t.clientY - start.y) * 1.5) return;
    void go(pos + (dx < 0 ? 1 : -1));
  };

  return (
    <div
      className="relative h-dvh w-screen overflow-hidden bg-black text-white"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Backdrop: fills the screen, drifting slowly, crossfading into the next.
          The wide backdrop on wide screens; the poster on upright ones (phones), where the backdrop would be a sliver. */}
      {layers.map(({ movie: layer, id }) => {
        const wide = backdropUrl(layer);
        const tall = portraitBackdropUrl(layer);
        return (
          <div
            key={id}
            className="absolute inset-0 animate-fade-in portrait:bottom-auto portrait:aspect-[2/3] portrait:overflow-hidden"
          >
            {wide || tall ? (
              <picture>
                {tall && <source media={PORTRAIT} srcSet={tall} />}
                <img
                  src={wide ?? tall}
                  alt=""
                  className="h-full w-full object-cover portrait:object-top motion-safe:animate-kenburns"
                  style={{ animationPlayState: paused ? "paused" : "running" }}
                />
              </picture>
            ) : (
              <div className="h-full w-full bg-blueish" />
            )}
            {/* Upright, the poster stops short of the bottom: fade its lower edge into the black under it */}
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black to-transparent landscape:hidden" />
          </div>
        );
      })}

      {/* Shade the left and bottom for the text, keep the right side of the picture bright */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/0 portrait:hidden" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black via-black/60 to-transparent portrait:h-1/2 portrait:via-black/80" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{ backgroundImage: GRAIN }}
      />

      {/* Header */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-end px-[clamp(1.25rem,4vw,4rem)] pt-6">
        <div className="flex items-center gap-2 font-sharetechmono text-xs text-whiteish/70 tabular-nums">
          {paused && (
            <span className="flex items-center gap-1 text-white/70">
              <Pause weight="fill" /> Held
            </span>
          )}
          <span>
            {String(pos + 1).padStart(2, "0")} / {String(order.length).padStart(2, "0")}
          </span>
          {/* Where the up next queue doesn't fit (phones, small windows), step through from here */}
          <span className="ml-1 flex gap-1.5 lg:hidden">
            <button className={`${BUTTON} backdrop-blur-md`} onClick={() => void go(pos - 1)} aria-label="Previous">
              <CaretLeft weight="bold" />
            </button>
            <button className={`${BUTTON} backdrop-blur-md`} onClick={() => void go(pos + 1)} aria-label="Next">
              <CaretRight weight="bold" />
            </button>
          </span>
        </div>
      </div>

      {/* The film */}
      <div
        key={movie.tmdbId}
        className="absolute bottom-0 left-0 flex max-w-[min(100%,1100px)] items-end gap-[clamp(1.25rem,3vw,3rem)] px-[clamp(1.25rem,4vw,4rem)] pb-[clamp(2.5rem,9vh,6rem)] portrait:pb-8"
        {...hold}
      >
        <Rise step={0} className="hidden shrink-0 sm:block">
          <TmdbPoster movie={movie} />
        </Rise>

        <div className="flex min-w-0 flex-1 flex-col gap-[clamp(0.5rem,1.6vh,1rem)]">
          <Rise step={1} className="flex items-center gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-md">
              {reason(movie)}
            </span>
            {movie.certification && (
              <span className="rounded border border-white/30 px-1.5 py-px font-sharetechmono text-[10px] text-white/70">
                {movie.certification}
              </span>
            )}
          </Rise>

          <Rise step={2}>
            <h1
              className={`font-bungee ${movie.title.length > 24 ? "text-[clamp(1.5rem,3.2vw,3.25rem)]" : "text-[clamp(1.75rem,4.6vw,4.5rem)]"} leading-[0.95] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]`}
            >
              {movie.title}
            </h1>
          </Rise>

          <Rise
            step={3}
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sharetechmono text-sm text-whiteish"
          >
            {movie.year > 0 && <span className="text-white">{movie.year}</span>}
            {runtime && (
              <>
                <Dot />
                <span>{runtime}</span>
              </>
            )}
            {movie.genres.length > 0 && (
              <span className="flex items-baseline gap-x-2.5 max-sm:basis-full">
                <span className="max-sm:hidden">
                  <Dot />
                </span>
                <span>{movie.genres.slice(0, 3).join(" / ")}</span>
              </span>
            )}
            {/* On phones the genres and scores get a line each, so no line starts or ends on a dot */}
            {movieScores.length > 0 && (
              <span className="flex items-baseline gap-x-2.5 max-sm:basis-full">
                {movieScores.map((score, i) => (
                  <span key={score.label} className="flex items-baseline gap-1">
                    <span className={i === 0 ? "max-sm:hidden" : undefined}>
                      <Dot />
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-whiteish/60">{score.label}</span>
                    <span className="text-white">{score.value}</span>
                  </span>
                ))}
              </span>
            )}
          </Rise>

          {movie.overview && (
            <Rise step={4}>
              <p className="line-clamp-3 max-w-[60ch] text-[clamp(0.8rem,1.05vw,1rem)] leading-relaxed text-white/75 text-pretty">
                {movie.overview}
              </p>
            </Rise>
          )}

          <Rise step={5} className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            {movie.youTubeTrailerId && (
              <a
                className={`${BUTTON_PRIMARY} flex items-center gap-1.5 !px-3 !py-1.5`}
                href={`https://www.youtube.com/watch?v=${movie.youTubeTrailerId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Play weight="fill" /> Trailer
              </a>
            )}
            {movie.imdbId && (
              <a
                className={`${BUTTON} !px-3 !py-1.5 backdrop-blur-md`}
                href={`https://www.imdb.com/title/${movie.imdbId}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                IMDb
              </a>
            )}
          </Rise>
        </div>
      </div>

      {/* Up next */}
      {upNext.length > 0 && (
        <div
          className="absolute right-[clamp(1.25rem,4vw,4rem)] bottom-[clamp(2.5rem,9vh,6rem)] hidden flex-col items-end gap-2 lg:flex"
          {...hold}
        >
          <div className="flex items-center gap-1.5">
            <span className={`${LABEL} mr-1`}>Up next</span>
            <button className={`${BUTTON} backdrop-blur-md`} onClick={() => void go(pos - 1)} aria-label="Previous">
              <CaretLeft weight="bold" />
            </button>
            <button className={`${BUTTON} backdrop-blur-md`} onClick={() => void go(pos + 1)} aria-label="Next">
              <CaretRight weight="bold" />
            </button>
          </div>
          <div className="flex items-end gap-2">
            {upNext.map((p, i) => {
              const next = at(p);
              return (
                <button
                  key={next.tmdbId}
                  onClick={() => void go(p)}
                  title={`${next.title} (${next.year})`}
                  className="group relative aspect-[2/3] w-[clamp(2.75rem,4.2vw,4.5rem)] shrink-0 cursor-pointer overflow-hidden rounded-md border border-white/10 bg-white/5 shadow-lg shadow-black/50 transition duration-300 hover:-translate-y-1 hover:border-white/40"
                  style={{ opacity: 1 - i * 0.12 }}
                >
                  {next.remotePoster && (
                    <img
                      src={tmdbImage(next.remotePoster, "w154")}
                      alt={next.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full animate-fade-in object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Countdown to the next one; runs out → advance. Holds while paused. */}
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
        <div
          key={`${movie.tmdbId}-${pos}`}
          className="h-full origin-left animate-countdown bg-gradient-to-r from-white/40 to-white/90"
          style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
          onAnimationEnd={() => void go(pos + 1)}
        />
      </div>
    </div>
  );
}

export default MovieSuggestor;
