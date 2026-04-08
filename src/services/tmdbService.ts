const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

export const fetchFromTMDB = async (endpoint: string, params: Record<string, string> = {}) => {
  if (!API_KEY) {
    console.error('❌ TMDB API Key is missing! Please add VITE_TMDB_API_KEY to your .env file');
    return null;
  }

  const queryParams = new URLSearchParams({
    api_key: API_KEY,
    ...params,
  });

  const url = `${TMDB_BASE_URL}${endpoint}?${queryParams}`;
  console.log('🌐 Fetching:', endpoint);

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('❌ TMDB API Error:', response.status, response.statusText);
      const errorText = await response.text();
      console.error('Error details:', errorText);
      throw new Error(`TMDB API Error: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('✅ Success:', endpoint, '- Got', data.results?.length || 0, 'items');
    return data;
  } catch (error) {
    console.error('❌ TMDB Fetch Error:', error);
    return null;
  }
};

export const getTrendingMovies = () => fetchFromTMDB('/trending/movie/week');
export const getPopularMovies = () => fetchFromTMDB('/movie/popular');
export const getTopRatedMovies = () => fetchFromTMDB('/movie/top_rated');
export const searchMovies = (query: string) => fetchFromTMDB('/search/movie', { query });
export const getMovieDetails = (id: string) => fetchFromTMDB(`/movie/${id}`);
export const getMovieVideos = (id: string) => fetchFromTMDB(`/movie/${id}/videos`);
export const getRecommendations = (id: string) => fetchFromTMDB(`/movie/${id}/recommendations`);
