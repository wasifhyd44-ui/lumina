/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  query, 
  addDoc, 
  serverTimestamp,
  where,
  orderBy,
  limit
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from './firebase';
import { 
  Play, 
  Info, 
  Plus, 
  Check, 
  Search, 
  Bell, 
  ChevronDown, 
  X, 
  Volume2, 
  VolumeX,
  Sparkles,
  LogOut,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { getMovieRecommendations } from './services/aiService';
import { 
  getTrendingMovies, 
  getPopularMovies, 
  getTopRatedMovies, 
  searchMovies, 
  getMovieVideos,
  getMovieDetails,
  getRecommendations
} from './services/tmdbService';
import { toast, Toaster } from 'sonner';

// --- Types ---
interface Movie {
  id: number;
  title: string;
  name?: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
}

// --- Components ---

const Navbar = ({ user, onLogin, onLogout, onSearch }: any) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 0);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    onSearch(query);
    if (query.length > 0 && location.pathname !== '/') {
      navigate('/');
    }
  };

  return (
    <nav className={`fixed top-0 z-50 w-full px-[4%] py-4 flex items-center justify-between transition-colors duration-500 ${isScrolled ? 'bg-[#141414]' : 'bg-gradient-to-b from-black/70 to-transparent'}`}>
      <div className="flex items-center gap-12">
        <Link to="/" className="flex items-center">
          <span className="text-netflix-red font-black text-3xl tracking-tighter uppercase cursor-pointer">Lumina</span>
        </Link>
        <div className="hidden lg:flex items-center gap-5">
          <Link to="/" className={`netflix-nav-link ${location.pathname === '/' ? 'active' : ''}`}>Home</Link>
          <Link to="/" className="netflix-nav-link">TV Shows</Link>
          <Link to="/" className="netflix-nav-link">Movies</Link>
          <Link to="/" className="netflix-nav-link">New & Popular</Link>
          <Link to="/" className="netflix-nav-link">My List</Link>
          <Link to="/" className="netflix-nav-link">Browse by Languages</Link>
        </div>
      </div>

      <div className="flex items-center gap-5 text-white">
        <div className={`flex items-center gap-2 bg-black/40 border border-white/20 rounded-sm px-2 py-1 transition-all duration-300 ${showSearch ? 'w-64 opacity-100' : 'w-0 opacity-0 pointer-events-none overflow-hidden'}`}>
          <Search size={18} className="text-gray-400" />
          <input 
            type="text" 
            placeholder="Titles, people, genres" 
            className="bg-transparent border-none outline-none text-sm w-full"
            onChange={handleSearchChange}
          />
        </div>
        <button onClick={() => setShowSearch(!showSearch)} className="hover:text-gray-300 transition-colors">
          <Search size={22} />
        </button>
        <button className="hidden sm:block hover:text-gray-300 transition-colors">
          <Bell size={22} />
        </button>
        
        {user ? (
          <div className="group relative flex items-center gap-2 cursor-pointer">
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt="Profile" 
              className="w-8 h-8 rounded-sm"
              referrerPolicy="no-referrer"
            />
            <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-300" />
            
            <div className="absolute top-full right-0 mt-2 w-48 bg-black/95 border border-white/10 rounded-sm py-2 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200">
              <div className="px-4 py-2 text-sm border-b border-white/10 mb-2">
                <p className="font-bold truncate">{user.displayName}</p>
                <p className="text-gray-400 text-xs truncate">{user.email}</p>
              </div>
              <button onClick={onLogout} className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10 transition-colors">
                <LogOut size={16} />
                Sign out of Lumina
              </button>
            </div>
          </div>
        ) : (
          <button 
            onClick={onLogin}
            className="bg-netflix-red text-white px-4 py-1.5 rounded-sm text-sm font-bold hover:bg-red-700 transition-colors"
          >
            Sign In
          </button>
        )}
      </div>
    </nav>
  );
};

const MovieCard = ({ movie, onToggleFavorite, isFavorite, index }: any) => {
  const [isHovered, setIsHovered] = useState(false);
  const [delayedHover, setDelayedHover] = useState(false);
  const navigate = useNavigate();
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    setIsHovered(true);
    hoverTimeoutRef.current = setTimeout(() => {
      setDelayedHover(true);
    }, 500);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setDelayedHover(false);
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
  };

  return (
    <div 
      className="relative flex-shrink-0 w-[19vw] min-w-[150px] group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ 
        transformOrigin: index === 0 ? 'left center' : 'center center'
      }}
    >
      <motion.div
        className="relative aspect-video rounded-md cursor-pointer overflow-hidden"
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        onClick={() => navigate(`/movie/${movie.id}`)}
      >
        <img 
          src={`https://image.tmdb.org/t/p/w500${movie.backdrop_path || movie.poster_path}`} 
          alt={movie.title || movie.name}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        
        {/* Gradient overlay on hover */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: isHovered ? 1 : 0 }}
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"
        />
      </motion.div>

      <AnimatePresence>
        {delayedHover && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="absolute top-full left-0 right-0 z-50 bg-[#181818] rounded-b-md shadow-2xl overflow-hidden mt-[-4px]"
            style={{
              boxShadow: 'rgba(0, 0, 0, 0.75) 0px 3px 10px'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/watch/${movie.id}`);
                    }}
                    className="w-9 h-9 flex items-center justify-center bg-white text-black rounded-full hover:bg-white/90 transition-all hover:scale-110"
                  >
                    <Play size={18} fill="currentColor" />
                  </button>
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onToggleFavorite(movie); 
                    }}
                    className="w-9 h-9 flex items-center justify-center border-2 border-gray-500 text-white rounded-full hover:border-white transition-all hover:scale-110"
                  >
                    {isFavorite ? <Check size={18} /> : <Plus size={18} />}
                  </button>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/movie/${movie.id}`);
                  }}
                  className="w-9 h-9 flex items-center justify-center border-2 border-gray-500 text-white rounded-full hover:border-white transition-all hover:scale-110"
                >
                  <ChevronDown size={18} />
                </button>
              </div>
              
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-green-400">{Math.round(movie.vote_average * 10)}% Match</span>
                <span className="px-1.5 py-0.5 border border-gray-500 text-[10px] rounded">
                  {movie.adult ? '18+' : '13+'}
                </span>
                <span className="text-gray-400">
                  {movie.release_date?.split('-')[0] || movie.first_air_date?.split('-')[0] || '2024'}
                </span>
                <span className="px-1.5 py-0.5 border border-gray-500 text-[10px] rounded font-bold">HD</span>
              </div>
              
              <div className="flex flex-wrap gap-1 text-xs text-gray-300">
                <span>Exciting</span>
                <span className="text-gray-600">•</span>
                <span>Suspenseful</span>
                <span className="text-gray-600">•</span>
                <span>Drama</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MovieRow = ({ title, movies, onToggleFavorite, favorites, isAI = false }: any) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const checkScroll = () => {
    if (rowRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
      setShowLeftArrow(scrollLeft > 0);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    const row = rowRef.current;
    if (row) {
      row.addEventListener('scroll', checkScroll);
      return () => row.removeEventListener('scroll', checkScroll);
    }
  }, [movies]);

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollAmount = clientWidth * 0.9;
      const scrollTo = direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount;
      rowRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  if (!movies || movies.length === 0) return null;

  return (
    <div 
      className="mb-8 relative group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2 px-[4%] mb-3">
        <h2 className="netflix-row-title !mb-0 !px-0">{title}</h2>
        {isAI && <Sparkles size={18} className="text-amber-400 animate-pulse" />}
      </div>
      
      <div className="relative">
        <AnimatePresence>
          {isHovered && showLeftArrow && (
            <motion.button 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => scroll('left')}
              className="absolute left-0 top-0 bottom-0 z-40 w-[4%] min-w-[60px] bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors"
            >
              <ChevronLeft size={50} className="text-white drop-shadow-lg" />
            </motion.button>
          )}
        </AnimatePresence>

        <div 
          ref={rowRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide px-[4%] pb-12 pt-2 netflix-row"
        >
          {movies.map((movie: Movie, index: number) => (
            <MovieCard 
              key={movie.id} 
              movie={movie} 
              index={index}
              onToggleFavorite={onToggleFavorite}
              isFavorite={favorites.some((f: any) => f.movieId === String(movie.id))}
            />
          ))}
        </div>

        <AnimatePresence>
          {isHovered && showRightArrow && (
            <motion.button 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => scroll('right')}
              className="absolute right-0 top-0 bottom-0 z-40 w-[4%] min-w-[60px] bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors"
            >
              <ChevronRight size={50} className="text-white drop-shadow-lg" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};


// --- Main App ---

import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  useNavigate, 
  useParams,
  Link,
  useLocation
} from 'react-router-dom';

// ... existing imports ...

// --- Pages ---

const Home = ({ user, onLogin, onLogout, trending, popular, topRated, recommendations, favorites, toggleFavorite, searchQuery, setSearchQuery, searchResults }: any) => {
  const heroMovie = trending[0];
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-netflix-black text-white font-sans selection:bg-netflix-red selection:text-white overflow-x-hidden">
      <Navbar 
        user={user} 
        onLogin={onLogin}
        onLogout={onLogout}
        onSearch={setSearchQuery}
      />

      <main className="relative pb-20">
        {searchQuery.length > 2 ? (
          <div className="pt-32 px-[4%] min-h-screen">
            <h2 className="text-2xl font-bold mb-8">Search results for "{searchQuery}"</h2>
            {searchResults.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {searchResults.map((movie: Movie) => (
                  <motion.div 
                    key={movie.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.05 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => navigate(`/movie/${movie.id}`)}
                    className="relative aspect-[2/3] rounded-md overflow-hidden cursor-pointer bg-gray-900 group"
                  >
                    <img 
                      src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} 
                      alt={movie.title || movie.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <h3 className="text-sm font-bold line-clamp-2">{movie.title || movie.name}</h3>
                        <div className="flex items-center gap-2 mt-1 text-xs">
                          <span className="text-green-400">{Math.round(movie.vote_average * 10)}%</span>
                          <span className="text-gray-400">{movie.release_date?.split('-')[0] || movie.first_air_date?.split('-')[0]}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-gray-400 text-lg">No results found for "{searchQuery}"</p>
                <p className="text-gray-500 text-sm mt-2">Try different keywords</p>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Billboard Section */}
            <section className="relative h-[56.25vw] max-h-[800px] w-full">
              <div className="absolute inset-0">
                <img 
                  src={`https://image.tmdb.org/t/p/original${heroMovie?.backdrop_path}`} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  alt="Hero"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-netflix-black via-netflix-black/40 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-netflix-black via-transparent to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-transparent" />
              </div>

              <div className="relative h-full flex flex-col justify-center px-[4%] max-w-[45%] pt-[10vh]">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4"
                >
                  <div className="flex items-center gap-2 mb-4">
                    <span className="bg-netflix-red text-white text-xs font-black px-2 py-1 rounded uppercase tracking-wider">Lumina</span>
                    <span className="text-white text-sm font-bold tracking-wider">Original</span>
                  </div>
                </motion.div>
                
                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-[4vw] font-black mb-4 tracking-tight leading-[0.95] drop-shadow-2xl"
                  style={{
                    textShadow: '2px 2px 4px rgba(0,0,0,0.45)'
                  }}
                >
                  {heroMovie?.title || heroMovie?.name}
                </motion.h1>
                
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="flex items-center gap-3 mb-4 text-sm font-semibold"
                >
                  <span className="text-green-400 text-lg">{Math.round(heroMovie?.vote_average * 10)}% Match</span>
                  <span className="text-white">{heroMovie?.release_date?.split('-')[0] || '2024'}</span>
                  <span className="px-2 py-0.5 border-2 border-gray-400 text-xs rounded">13+</span>
                  <span className="px-2 py-0.5 border-2 border-gray-400 text-xs rounded font-bold">HD</span>
                </motion.div>
                
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-[1.2vw] text-white mb-6 line-clamp-3 drop-shadow-lg font-normal leading-relaxed"
                  style={{
                    textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
                  }}
                >
                  {heroMovie?.overview}
                </motion.p>
                
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="flex items-center gap-3"
                >
                  <Link 
                    to={`/watch/${heroMovie?.id}`}
                    className="netflix-button-primary !px-8 !py-3 text-[1.2vw] !gap-3 hover:scale-105 transition-transform"
                  >
                    <Play size={28} fill="currentColor" />
                    <span className="font-bold">Play</span>
                  </Link>
                  <Link 
                    to={`/movie/${heroMovie?.id}`}
                    className="netflix-button-secondary !px-8 !py-3 text-[1.2vw] !gap-3 hover:scale-105 transition-transform"
                  >
                    <Info size={28} />
                    <span className="font-bold">More Info</span>
                  </Link>
                </motion.div>
              </div>

              <div className="absolute right-[4%] bottom-[35%] flex items-center gap-2">
                <button className="p-2 border-2 border-white/60 rounded-full bg-black/30 backdrop-blur-sm text-white hover:bg-white/20 hover:border-white transition-all">
                  <VolumeX size={20} />
                </button>
                <div className="bg-black/50 backdrop-blur-sm px-4 py-2 border-l-4 border-gray-400 text-sm font-bold rounded">
                  13+
                </div>
              </div>
            </section>

            {/* Movie Rows */}
            <div className="-mt-[15vw] relative z-20 space-y-6">
              <MovieRow 
                title="Suggested for You" 
                movies={recommendations} 
                onToggleFavorite={toggleFavorite}
                favorites={favorites}
                isAI 
              />
              <MovieRow 
                title="Trending Now" 
                movies={trending} 
                onToggleFavorite={toggleFavorite}
                favorites={favorites}
              />
              <MovieRow 
                title="Popular on Lumina" 
                movies={popular} 
                onToggleFavorite={toggleFavorite}
                favorites={favorites}
              />
              <MovieRow 
                title="Top Rated" 
                movies={topRated} 
                onToggleFavorite={toggleFavorite}
                favorites={favorites}
              />
              {favorites.length > 0 && (
                <MovieRow 
                  title="My List" 
                  movies={favorites.map(f => ({ id: Number(f.movieId), title: f.title, poster_path: f.posterPath, backdrop_path: f.posterPath }))} 
                  onToggleFavorite={toggleFavorite}
                  favorites={favorites}
                />
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

const MovieDetail = ({ user, onLogin, onLogout, onSearch, favorites, onToggleFavorite }: any) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [movie, setMovie] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Movie[]>([]);

  useEffect(() => {
    const loadMovie = async () => {
      if (!id) return;
      setLoading(true);
      const data = await getMovieDetails(id);
      const recs = await getRecommendations(id);
      setMovie(data);
      setRecommendations(recs?.results || []);
      setLoading(false);
      window.scrollTo(0, 0);
    };
    loadMovie();
  }, [id]);

  if (loading) return <LoadingScreen />;
  if (!movie) return <div className="h-screen flex items-center justify-center">Movie not found</div>;

  const isFavorite = favorites.some((f: any) => f.movieId === String(movie.id));

  return (
    <div className="min-h-screen bg-netflix-black text-white">
      <Navbar 
        user={user} 
        onLogin={onLogin} 
        onLogout={onLogout} 
        onSearch={onSearch} 
      />

      <div className="relative h-[70vh] w-full pt-16">
        <div className="absolute inset-0">
          <img 
            src={`https://image.tmdb.org/t/p/original${movie.backdrop_path}`} 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-netflix-black via-netflix-black/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-netflix-black/80 via-transparent to-transparent" />
        </div>
        
        <div className="relative h-full flex flex-col justify-end p-[4%] pb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl"
          >
            <h1 className="text-5xl md:text-7xl font-black mb-6 drop-shadow-2xl">{movie.title}</h1>
            
            <div className="flex items-center gap-4 mb-6 text-lg font-semibold">
              <span className="text-green-400 text-xl">{Math.round(movie.vote_average * 10)}% Match</span>
              <span className="text-gray-300">{movie.release_date?.split('-')[0]}</span>
              <span className="px-2 py-1 border-2 border-white/60 text-sm rounded">13+</span>
              <span className="text-gray-300">{movie.runtime}m</span>
              <span className="px-2 py-1 border-2 border-white/60 text-sm rounded font-bold">HD</span>
            </div>
            
            <div className="flex items-center gap-4 mb-6">
              <Link to={`/watch/${movie.id}`} className="netflix-button-primary !px-12 !py-4 text-xl hover:scale-105 transition-transform">
                <Play size={32} fill="currentColor" />
                <span className="font-bold">Play</span>
              </Link>
              <button 
                onClick={() => onToggleFavorite(movie)}
                className={`w-14 h-14 flex items-center justify-center rounded-full border-2 transition-all hover:scale-110 ${isFavorite ? 'bg-white text-black border-white' : 'bg-black/40 text-white border-white/60 hover:border-white backdrop-blur-sm'}`}
              >
                {isFavorite ? <Check size={32} /> : <Plus size={32} />}
              </button>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="p-[4%] grid grid-cols-1 md:grid-cols-3 gap-12 -mt-8">
        <div className="md:col-span-2 space-y-8">
          <p className="text-xl leading-relaxed text-gray-200">{movie.overview}</p>
        </div>
        <div className="space-y-6 text-base">
          <p><span className="text-gray-500">Cast:</span> <span className="text-gray-300">Actor Name, Another Actor, More...</span></p>
          <p><span className="text-gray-500">Genres:</span> <span className="text-gray-300">{movie.genres?.map((g: any) => g.name).join(', ')}</span></p>
          <p><span className="text-gray-500">This movie is:</span> <span className="text-gray-300">Exciting, Mind-bending, Gritty</span></p>
        </div>
      </div>

      {recommendations.length > 0 && (
        <div className="px-[4%] pb-20">
          <h2 className="text-2xl font-bold mb-6">More Like This</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {recommendations.slice(0, 12).map(m => (
              <motion.div 
                key={m.id} 
                whileHover={{ scale: 1.05 }}
                className="aspect-video rounded-md overflow-hidden cursor-pointer group relative"
                onClick={() => navigate(`/movie/${m.id}`)}
              >
                <img 
                  src={`https://image.tmdb.org/t/p/w500${m.backdrop_path || m.poster_path}`} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute bottom-2 left-2 right-2">
                    <p className="text-xs font-bold line-clamp-2">{m.title || m.name}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

const Watch = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadVideo = async () => {
      if (!id) return;
      const res = await getMovieVideos(id);
      const trailer = res?.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube');
      setVideo(trailer || res?.results?.[0]);
      setLoading(false);
    };
    loadVideo();
  }, [id]);

  if (loading) return <LoadingScreen />;

  return (
    <div className="h-screen w-full bg-black relative">
      <button 
        onClick={() => navigate(-1)}
        className="absolute top-8 left-8 z-50 p-2 text-white hover:scale-110 transition-transform flex items-center gap-2"
      >
        <ChevronLeft size={40} />
        <span className="text-xl font-bold">Back</span>
      </button>

      {video ? (
        <div className="w-full h-full">
          <iframe
            src={`https://www.youtube.com/embed/${video.key}?autoplay=1&controls=1&modestbranding=1&rel=0&showinfo=0`}
            className="w-full h-full"
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="h-full flex flex-col items-center justify-center text-white gap-4">
          <p className="text-2xl font-bold">Trailer not available</p>
          <button onClick={() => navigate(-1)} className="netflix-button-primary">Go Back</button>
        </div>
      )}
    </div>
  );
};

const LoadingScreen = () => (
  <div className="h-screen w-full flex items-center justify-center bg-netflix-black">
    <motion.div 
      animate={{ scale: [1, 1.2, 1], opacity: [1, 0.5, 1] }}
      transition={{ duration: 1.5, repeat: Infinity }}
      className="text-netflix-red font-black text-5xl tracking-tighter uppercase"
    >
      Lumina
    </motion.div>
  </div>
);

const Footer = () => (
  <footer className="bg-netflix-black pt-20 pb-10 px-[4%] text-gray-500 text-sm">
    <div className="max-w-5xl mx-auto">
      <div className="flex gap-6 mb-8">
        <a href="#" className="hover:text-white transition-colors">Facebook</a>
        <a href="#" className="hover:text-white transition-colors">Instagram</a>
        <a href="#" className="hover:text-white transition-colors">Twitter</a>
        <a href="#" className="hover:text-white transition-colors">YouTube</a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        <a href="#" className="hover:underline">Audio Description</a>
        <a href="#" className="hover:underline">Help Center</a>
        <a href="#" className="hover:underline">Gift Cards</a>
        <a href="#" className="hover:underline">Media Center</a>
        <a href="#" className="hover:underline">Investor Relations</a>
        <a href="#" className="hover:underline">Jobs</a>
        <a href="#" className="hover:underline">Terms of Use</a>
        <a href="#" className="hover:underline">Privacy</a>
        <a href="#" className="hover:underline">Legal Notices</a>
        <a href="#" className="hover:underline">Cookie Preferences</a>
        <a href="#" className="hover:underline">Corporate Information</a>
        <a href="#" className="hover:underline">Contact Us</a>
      </div>
      <p className="text-xs">© 2026 Lumina Stream, Inc.</p>
    </div>
  </footer>
);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [trending, setTrending] = useState<Movie[]>([]);
  const [popular, setPopular] = useState<Movie[]>([]);
  const [topRated, setTopRated] = useState<Movie[]>([]);
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  // Fetch initial data
  useEffect(() => {
    const loadData = async () => {
      console.log('🎬 Loading movie data...');
      console.log('API Key present:', !!import.meta.env.VITE_TMDB_API_KEY);
      
      try {
        const [t, p, tr] = await Promise.all([
          getTrendingMovies(),
          getPopularMovies(),
          getTopRatedMovies()
        ]);
        
        console.log('✅ Trending:', t?.results?.length || 0, 'movies');
        console.log('✅ Popular:', p?.results?.length || 0, 'movies');
        console.log('✅ Top Rated:', tr?.results?.length || 0, 'movies');
        
        setTrending(t?.results || []);
        setPopular(p?.results || []);
        setTopRated(tr?.results || []);
      } catch (error) {
        console.error('❌ Error loading movies:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Listen to Firestore data
  useEffect(() => {
    if (!user) {
      setFavorites([]);
      setHistory([]);
      return;
    }

    const favQuery = query(collection(db, 'favorites'), where('userId', '==', user.uid));
    const histQuery = query(collection(db, 'history'), where('userId', '==', user.uid), orderBy('watchedAt', 'desc'), limit(10));

    const unsubFav = onSnapshot(favQuery, (snap) => {
      setFavorites(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.GET, 'favorites'));

    const unsubHist = onSnapshot(histQuery, (snap) => {
      setHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.GET, 'history'));

    return () => {
      unsubFav();
      unsubHist();
    };
  }, [user]);

  // AI Recommendations
  useEffect(() => {
    if ((history.length > 0 || favorites.length > 0) && trending.length > 0) {
      const allMovies = [...trending, ...popular, ...topRated];
      const timer = setTimeout(async () => {
        const recIds = await getMovieRecommendations(history, favorites, allMovies);
        const recs = allMovies.filter(m => recIds.includes(String(m.id)));
        setRecommendations(recs);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [history, favorites, trending]);

  // Search logic
  useEffect(() => {
    if (searchQuery.length > 2) {
      const timer = setTimeout(async () => {
        const res = await searchMovies(searchQuery);
        setSearchResults(res?.results || []);
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success('Signed in successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to sign in');
    }
  };

  const handleLogout = () => signOut(auth);

  const toggleFavorite = async (movie: Movie) => {
    if (!user) return handleLogin();

    const existing = favorites.find(f => f.movieId === String(movie.id));
    if (existing) {
      // For simplicity in this demo, we'd normally deleteDoc
      // But let's just toast for now or implement real delete if needed
      toast.info('Already in My List');
    } else {
      try {
        await addDoc(collection(db, 'favorites'), {
          userId: user.uid,
          movieId: String(movie.id),
          title: movie.title || movie.name,
          posterPath: movie.poster_path,
          addedAt: serverTimestamp()
        });
        toast.success('Added to My List');
      } catch (e) { handleFirestoreError(e, OperationType.CREATE, 'favorites'); }
    }
  };

  const navigateToDetail = (movie: Movie) => {
    // This will be handled by Link or useNavigate in components
  };

  if (loading) return <LoadingScreen />;

  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={
            <Home 
              user={user}
              onLogin={handleLogin}
              onLogout={handleLogout}
              trending={trending}
              popular={popular}
              topRated={topRated}
              recommendations={recommendations}
              favorites={favorites}
              toggleFavorite={toggleFavorite}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              searchResults={searchResults}
            />
          } />
          <Route path="/movie/:id" element={
            <MovieDetail 
              user={user}
              onLogin={handleLogin}
              onLogout={handleLogout}
              onSearch={setSearchQuery}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
            />
          } />
          <Route path="/watch/:id" element={<Watch />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
