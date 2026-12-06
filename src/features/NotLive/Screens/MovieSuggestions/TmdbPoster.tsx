import { tmdbImage } from "./tmdbImage";

/** The film's poster as a card that tilts towards you on hover; opens its IMDb page. */
function TmdbPoster({ movie }: { movie: Movie }) {
  if (!movie.remotePoster) return null;

  return (
    <a
      href={movie.imdbId ? `https://www.imdb.com/title/${movie.imdbId}` : undefined}
      target="_blank"
      rel="noopener noreferrer"
      className="group block [perspective:900px]"
    >
      <div className="relative aspect-[2/3] h-[clamp(11rem,40vh,26rem)] overflow-hidden rounded-xl border border-white/15 shadow-2xl shadow-black/70 transition duration-500 ease-out group-hover:[transform:rotateY(-6deg)_rotateX(3deg)_scale(1.03)]">
        <img src={tmdbImage(movie.remotePoster, "w500")} alt={movie.title} className="h-full w-full object-cover" />
        {/* Glossy sheen that slides across on hover */}
        <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition duration-700 group-hover:translate-x-full" />
        <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
      </div>
    </a>
  );
}

export default TmdbPoster;
