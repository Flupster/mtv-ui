import { useEffect, useState, useCallback } from "react";
import { socket } from "@/lib/socket";
import { useControlBarVisible } from "./controlBarStore";
import { parse } from "parse-torrent-title";
import { usePlayer } from "@/features/Player/usePlayer";
import { Star } from "@phosphor-icons/react";
import { logger } from "@/lib/log";

const log = logger("media");

type TmdbExternalIds = {
  id?: number;
  imdb_id?: string | null;
  freebase_mid?: string | null;
  freebase_id?: string | null;
  tvdb_id?: number | null;
  tvrage_id?: number | null;
  wikidata_id?: string | null;
  facebook_id?: string | null;
  instagram_id?: string | null;
  twitter_id?: string | null;
};

type TmdbMeta = {
  id: number;
  title?: string;
  vote_average?: number;
  vote_count?: number;
  first_air_date?: string;
  poster_path?: string | null;
};

type SeriesGraphRating = {
  vote_average?: number;
  num_votes?: number;
  episode_number: number;
  name: string;
  season_number: number;
  tconst: string;
};

type SeriesGraphRatingsResponse = [{ episodes: SeriesGraphRating[] }];

type Meta = {
  external_ids: TmdbExternalIds | null;
  episode_rating: SeriesGraphRating | null;
  meta: TmdbMeta | null;
};

const NO_META: Meta = { external_ids: null, episode_rating: null, meta: null };

const MediaTitle = () => {
  const [mediaInfo, setMediaInfo] = useState({
    title: null as string | null,
    year: null as number | null,
    season: null as number | null,
    episode: null as number | null,
    pretty: null as string | null,
  });

  // Each lookup result is tagged with the file it was for; a result for any other file is ignored.
  const lookupKey = mediaInfo.title
    ? [mediaInfo.title, mediaInfo.year, mediaInfo.season, mediaInfo.episode].join("|")
    : null;
  const [lookup, setLookup] = useState<(Meta & { key: string }) | null>(null);
  const meta = lookup && lookup.key === lookupKey ? lookup : NO_META;

  const showControlBar = useControlBarVisible();
  const { player } = usePlayer();

  const openImdb = useCallback(() => {
    if (meta.external_ids?.imdb_id) {
      window.open(`https://www.imdb.com/title/${meta.external_ids.imdb_id}`, "_blank", "noopener,noreferrer");
      return;
    }

    if (!mediaInfo.title) return;

    const query = encodeURIComponent(`${mediaInfo.title} ${mediaInfo.year ?? ""}`);

    window.open(`https://www.imdb.com/find?q=${query}`, "_blank", "noopener,noreferrer");
  }, [mediaInfo, meta.external_ids]);

  const openImdbEpisode = useCallback(() => {
    if (meta.episode_rating?.tconst) {
      window.open(`https://www.imdb.com/title/${meta.episode_rating.tconst}`, "_blank", "noopener,noreferrer");
    }
  }, [meta.episode_rating]);

  const getMeta = async (type: "movie" | "tv", query: string, year: number | null, signal: AbortSignal) => {
    const params = new URLSearchParams({ query });
    if (year) params.set("year", String(year));
    const res = await fetch(`/api/tmdb/search/${type}?${params}`, { signal });
    if (!res.ok) {
      log.error("TMDB search failed", { status: res.status, body: await res.text() });
      return null;
    }
    return (await res.json()) as TmdbMeta;
  };

  const getExternalIds = async (type: "movie" | "tv", id: number, signal: AbortSignal) => {
    const res = await fetch(`/api/tmdb/${type}/${id}/external_ids`, { signal });
    if (!res.ok) {
      log.error("TMDB external IDs failed", { status: res.status, body: await res.text() });
      return null;
    }
    return (await res.json()) as TmdbExternalIds;
  };

  const getEpisodeRatings = async (id: number, signal: AbortSignal) => {
    const res = await fetch(`/api/tmdb/tv/${id}/episode_ratings`, { signal });
    if (!res.ok) {
      log.error("SeriesGraph episode ratings failed", { status: res.status, body: await res.text() });
      return null;
    }
    const data = (await res.json()) as SeriesGraphRatingsResponse;

    // get an array of all the ratings flattened
    const ratings = data.map((r) => r.episodes).flat();
    return ratings;
  };

  useEffect(() => {
    if (!lookupKey || !mediaInfo.title) return;

    const key = lookupKey;
    const setMeta = (m: Meta) => setLookup({ ...m, key });
    const controller = new AbortController();
    const mediaType = mediaInfo.episode ? "tv" : "movie";

    (async () => {
      try {
        const { signal } = controller;
        const metaJson = await getMeta(mediaType, mediaInfo.title!, mediaInfo.year, signal);
        if (!metaJson) {
          setMeta(NO_META);
          return;
        }

        const externalIdsJson = await getExternalIds(mediaType, metaJson.id, signal);
        if (!externalIdsJson) {
          return;
        }

        if (metaJson.id && mediaType === "tv") {
          const episodeRatings = await getEpisodeRatings(metaJson.id, signal);
          const episodeRating = episodeRatings?.find(
            (r) => r.episode_number === mediaInfo.episode && r.season_number === mediaInfo.season,
          );
          setMeta({
            external_ids: externalIdsJson,
            meta: metaJson,
            episode_rating: episodeRating ?? null,
          });
          return;
        }

        if (metaJson.id) {
          setMeta({
            external_ids: externalIdsJson,
            meta: metaJson,
            episode_rating: null,
          });
        } else {
          setMeta(NO_META);
        }
      } catch (err) {
        // A newer file replaced this one mid-lookup; its own lookup is already running.
        if (controller.signal.aborted) return;
        log.error("Couldn't load TMDB details", err);
        setMeta(NO_META);
      }
    })();

    return () => controller.abort();
  }, [lookupKey]);

  const onFileNameChange = useCallback((fileName: string | null) => {
    if (!fileName) {
      setMediaInfo({ title: null, year: null, episode: null, season: null, pretty: null });
      return;
    }

    try {
      const parsed = parse(fileName);
      const season = parsed.season?.toString().padStart(2, "0");
      const episode = parsed.episode?.toString().padStart(2, "0");
      const thirtyrocks = parsed.title?.toLowerCase().includes("30 rock") ?? false;
      const year = parsed.year && thirtyrocks ? 2006 : parsed.year;
      log.debug("Parsed file name", parsed);
      setMediaInfo({
        title: parsed.title ?? fileName,
        year: year ?? null,
        season: parsed.season ?? null,
        episode: parsed.episode ?? null,
        pretty: season && episode ? `S${season}E${episode}` : null,
      });
    } catch (error) {
      log.error("Couldn't parse the file name", error);
      setMediaInfo({ title: fileName, year: null, episode: null, season: null, pretty: null });
    }
  }, []);

  const onPause = useCallback(() => {
    setMediaInfo({ title: null, year: null, episode: null, season: null, pretty: null });
  }, []);

  const onPlay = useCallback(() => {
    socket.emit("get-file-name", onFileNameChange);
  }, [onFileNameChange]);

  useEffect(() => {
    player.on("playbackPaused", onPause);
    player.on("playbackPlaying", onPlay);
    socket.on("file-name", onFileNameChange);

    return () => {
      socket.off("file-name", onFileNameChange);
      player.off("playbackPaused", onPause);
      player.off("playbackPlaying", onPlay);
    };
  }, [player, onPause, onPlay, onFileNameChange]);

  return (
    <div
      inert={!showControlBar}
      className={`
        flex w-full transition-all duration-1000 rounded-lg select-none [text-shadow:_0_1px_0_rgb(0_0_0_/_50%)]
        ${showControlBar ? "opacity-100" : "opacity-0"}
      `}
    >
      <div className="flex flex-col gap-1 text-whiteish font-square text-sm max-w-full pl-5">
        {meta.meta?.poster_path && (
          <div className="relative self-start w-[154px] h-[231px] max-sm:hidden [@media(max-height:500px)]:hidden opacity-50 hover:opacity-100 transition-opacity duration-700 rounded-md overflow-hidden">
            <div className="absolute inset-0 rounded-md bg-black/50 backdrop-blur-md z-100" />

            <img
              src={`https://image.tmdb.org/t/p/w154${meta.meta.poster_path}`}
              width={154}
              height={231}
              loading="lazy"
              className="relative z-110 w-full h-full object-cover rounded-md shadow-md cursor-pointer"
              onClick={openImdb}
            />

            {meta.meta?.vote_average && (
              <div className="absolute left-0 bottom-0 z-120 flex items-center gap-1 px-2 py-0.5 rounded-bl-md bg-black/60 backdrop-blur-sm text-xs text-white ">
                <Star weight="fill" className="cursor-pointer" size={12} />
                <span>{meta.meta.vote_average.toFixed(1)}</span>
              </div>
            )}

            {mediaInfo.year && (
              <div className="absolute right-0 bottom-0 z-120 flex items-center gap-1 px-2 py-0.5 rounded-br-md bg-black/60 backdrop-blur-sm text-xs text-white">
                <span>{mediaInfo.year}</span>
              </div>
            )}
          </div>
        )}
        <div className="flex gap-2 items-center truncate">
          {mediaInfo.title && (
            <div className="text-base font-medium tracking-wide truncate cursor-pointer" onClick={openImdb}>
              {mediaInfo.title}
            </div>
          )}

          {meta.episode_rating && (
            <div
              className="text-xs font-bungee font-light ml-0.5 bg-greenish/30 px-2 py-1 rounded-md text-nowrap cursor-pointer"
              onClick={openImdbEpisode}
            >
              {mediaInfo.pretty} - {meta.episode_rating.name} ★{(meta.episode_rating.vote_average ?? 0).toFixed(1)}
            </div>
          )}
          {mediaInfo.pretty && !meta.episode_rating && (
            <div className="text-xs font-bungee font-light ml-0.5 bg-blueish/30 px-2 py-1 rounded-md text-nowrap">
              {mediaInfo.pretty}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaTitle;
