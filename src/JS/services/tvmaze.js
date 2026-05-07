const PLACEHOLDER_IMAGE = "https://placehold.co/210x295";

export const searchShows = async (query) => {
  const URL = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`;
  const results = await fetch(URL).then(res => res.json());

  return results.map(({ show }) => ({
    id: show.id,
    name: show.name,
    rating: show.rating,
    image: show.image?.medium ?? PLACEHOLDER_IMAGE,
    summary: show.summary,
    genres: show.genres,
    status: show.status,
    premiered: show.premiered
  }));
};

export const getShowData = async (id) => {
  const URL = `https://api.tvmaze.com/shows/${id}`;
  const data = await fetch(URL).then(res => res.json());

  return {
    id: data.id,
    name: data.name,
    rating: data.rating,
    image: data.image?.medium ?? PLACEHOLDER_IMAGE,
    summary: data.summary,
    genres: data.genres,
    status: data.status,
    premiered: data.premiered,
    network: data.network?.name ?? data.webChannel?.name ?? "Unknown"
  };
};

export const getEpisodeList = async (id) => {
  const URL = `https://api.tvmaze.com/shows/${id}/episodes`;
  const episodes = await fetch(URL).then(res => res.json());

  const episodeList = episodes.map(episode => ({
    number: episode.number,
    season: episode.season,
    name: episode.name,
    rating: episode.rating.average
  }));

  const episodesBySeason = episodeList.reduce((acc, episode) => {
    const key = episode.season;
    if (!acc[key]) acc[key] = [];
    acc[key].push(episode);
    return acc;
  }, {});
  return episodesBySeason;
};