import { useState, useEffect, useCallback } from "react";
import TmdbPoster from "./TmdbPoster";
import { logger } from "@/lib/log";
import { tmdbImage } from "./tmdbImage";

const log = logger("suggestions");

function GenrePill({ genre }: { genre: string }) {
  return (
    <span
      key={genre}
      className="px-4 py-2 bg-gradient-to-r from-black/60 to-gray-900/60 backdrop-blur-sm border border-gray-500/30 rounded-full text-sm font-medium text-gray-300 hover:text-white hover:border-gray-400/50 transition-all duration-300 shadow-lg"
    >
      {genre}
    </span>
  );
}

function MovieSuggestorButton({ text, onClick }: { text: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-8 right-8 z-50 px-6 py-3 bg-gradient-to-r from-black/20 to-gray-900/20 backdrop-blur-md border border-gray-500/40 rounded-lg text-gray-200 font-medium hover:from-black/40 hover:to-gray-900/40 hover:border-gray-400/60 hover:text-white transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105"
    >
      {text}
    </button>
  );
}

function MovieSuggestor() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [movie, setMovie] = useState<Movie | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [fading, setFading] = useState(false);

  const getMovieSuggestions = async () => {
    const res = await fetch(`https://minusten.tv/api/radarr/moviesuggestions`);
    if (!res.ok) {
      const e = { status: res.status, message: await res.text() };
      log.error("Couldn't load suggestions", { status: e.status, message: e.message });
      return null;
    }
    return (await res.json()) as Movie[];
  };

  const handleMouseEnter = () => setIsPaused(true);
  const handleMouseLeave = () => setIsPaused(false);

  const getBackgroundImage = (movie: Movie) => {
    const fanart = movie.images.find((image) => image.coverType === "fanart");
    return fanart ?? null;
  };

  const showNextMovie = useCallback(() => {
    log.debug("Next suggestion", movie?.title);
    setFading(true);

    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * movies.length);
      setMovie(movies[randomIndex]);
      setFading(false);
    }, 1000);
  }, [movies]);

  useEffect(() => {
    (async () => {
      const suggestedMovies = await getMovieSuggestions();
      if (!suggestedMovies) return;
      setMovies(suggestedMovies);
      const randomIndex = Math.floor(Math.random() * suggestedMovies.length);
      log.debug("First suggestion", suggestedMovies[randomIndex].title);
      setMovie(suggestedMovies[randomIndex]);
    })();
  }, []);

  // Handle auto-transitions
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isPaused) showNextMovie();
    }, 10000);
    return () => clearInterval(interval);
  }, [isPaused, showNextMovie]);

  // Handle window visibility
  useEffect(() => {
    const handleVisibilityChange = () => setIsPaused(document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  if (!movie) return <div className="h-screen w-screen bg-black"></div>;

  return (
    <div className="relative w-screen h-screen" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <div className="absolute inset-0">
        <img
          src={tmdbImage(getBackgroundImage(movie)?.remoteUrl, "w1280")}
          className="absolute ml-64 mt-20 w-full h-full object-cover blur-sm scale-125 transition-opacity duration-1000"
          style={{ opacity: fading ? 0 : 1 }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/80 to-black/90" />
        <div className="absolute inset-0 bg-img-gradient" />
      </div>

      <div
        className="flex h-full items-center justify-center mx-32 transition-all duration-1000"
        style={{ opacity: fading ? 0 : 1 }}
      >
        <div className="flex max-w-[1920px]">
          <div className="w-1/3 flex relative hover:scale-110 transition-transform duration-500 font-square">
            <TmdbPoster movie={movie} />
          </div>

          <div className="w-full flex flex-col px-8">
            <h1 className="text-6xl font-black text-center pt-10 h-auto bg-gradient-to-b from-white via-gray-200 to-gray-400 bg-clip-text text-transparent drop-shadow-2xl tracking-tight font-bungee">
              {movie.title}
            </h1>

            <div className="flex-1 flex items-center justify-center">
              <p className="text-xl leading-relaxed text-center max-w-4xl text-gray-100 drop-shadow-lg font-light tracking-wide">
                {movie.overview}
              </p>
            </div>

            <div className="flex flex-wrap gap-4 justify-center pb-10 font-sharetechmono">
              {movie.genres.map((genre) => (
                <GenrePill key={genre} genre={genre} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <MovieSuggestorButton onClick={showNextMovie} text="Next" />
    </div>
  );
}

export default MovieSuggestor;
