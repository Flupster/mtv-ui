import { Star } from "@phosphor-icons/react";
import { tmdbImage } from "./tmdbImage";

function TmdbPoster({ movie }: { movie: Movie }) {
  const openImdbPopup = () =>
    window.open(`https://www.imdb.com/title/${movie.imdbId}`, "_blank", "noopener,noreferrer");

  return (
    <div className="cursor-pointer font-square" onClick={openImdbPopup}>
      <img
        src={tmdbImage(movie.remotePoster, "w780")}
        alt={movie.title}
        className="max-h-full max-w-full min-h-96 min-w-64 w-auto h-auto object-contain rounded-2xl drop-shadow-2xl"
      />

      {movie.ratings.imdb?.value && (
        <div className="absolute -left-0.5 -bottom-0.5 px-2 py-1 flex items-center rounded-tr-lg rounded-bl-lg bg-black/70 backdrop-blur-sm text-gray-200 text-[clamp(1rem,0.8vw,1rem)] shadow-lg border-t border-r border-gray-600/30">
          <span className="flex items-center">
            <Star weight="fill" className="cursor-pointer mr-1" size={14} />
            {movie.ratings.imdb.value.toFixed(1)}
          </span>
        </div>
      )}

      {movie.year && (
        <div className="absolute -right-0.5 -bottom-0.5 px-2 py-1 flex items-center rounded-tl-lg rounded-br-lg bg-black/70 backdrop-blur-sm text-gray-200 text-[clamp(1rem,0.8vw,1rem)] shadow-lg border-t border-l border-gray-600/30">
          <span>{movie.year}</span>
        </div>
      )}
    </div>
  );
}

export default TmdbPoster;
