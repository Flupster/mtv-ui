interface Movie {
  title: string;
  sortTitle: string;
  originalLanguage: {
    id: number;
    name: string;
  };
  status: string;
  overview: string;
  inCinemas: string; // ISO date string
  physicalRelease: string; // ISO date string
  digitalRelease: string; // ISO date string
  images: {
    coverType: string;
    remoteUrl: string;
  }[];
  website: string;
  remotePoster: string;
  year: number;
  youTubeTrailerId: string;
  studio: string;
  runtime: number;
  imdbId: string;
  tmdbId: number;
  folder: string;
  certification: string;
  popularity: number;
  genres: string[];
  ratings: {
    imdb: Rating;
    tmdb: Rating;
    metacritic: Rating;
    rottenTomatoes: Rating;
    trakt: Rating;
  };
  isExcluded: boolean;
  isExisting: boolean;
  isTrending: boolean;
  isPopular: boolean;
  isRecommendation: boolean;
}

interface Rating {
  votes: number;
  value: number;
  type: string;
}
