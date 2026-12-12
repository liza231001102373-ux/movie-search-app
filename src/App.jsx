
import { useEffect, useState } from "react";
import axios from "axios";
import {
  Search, Heart, Star, Film, X, ChevronLeft,
  ChevronRight, Play, Clapperboard
} from "lucide-react";
import "./App.css";

const API_URL = "https://www.omdbapi.com/";
const API_KEY = import.meta.env.VITE_OMDB_API_KEY;

function App() {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("home");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("movieFavorites")) || [];
    } catch {
      return [];
    }
  });

  // Save favorites in LocalStorage
  useEffect(() => {
    localStorage.setItem("movieFavorites", JSON.stringify(favorites));
  }, [favorites]);

  // Debounced movie search
  useEffect(() => {
    if (activeTab !== "home" || query.trim().length < 2) {
      setMovies([]);
      setTotalResults(0);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get(API_URL, {
          params: {
            apikey: API_KEY,
            s: query.trim(),
            page: page,
            type: "movie"
          },
          signal: controller.signal
        });

        if (response.data.Response === "True") {
          setMovies(response.data.Search || []);
          setTotalResults(Number(response.data.totalResults) || 0);
        } else {
          setMovies([]);
          setTotalResults(0);
          setError(response.data.Error || "No movies found.");
        }
      } catch (err) {
        if (err.code !== "ERR_CANCELED") {
          setError("Unable to load movies. Check your API key or internet.");
          setMovies([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, page, activeTab]);

  // Search input
  const handleSearch = (value) => {
    setQuery(value);
    setPage(1);
  };

  // Add or remove favorites
  const toggleFavorite = (movie) => {
    setFavorites((previous) => {
      const exists = previous.some(
        (item) => item.imdbID === movie.imdbID
      );

      if (exists) {
        return previous.filter(
          (item) => item.imdbID !== movie.imdbID
        );
      }

      return [...previous, movie];
    });
  };

  const isFavorite = (id) =>
    favorites.some((movie) => movie.imdbID === id);

  // Fetch full movie details
  const openDetails = async (id) => {
    setDetailsLoading(true);
    setSelectedMovie({ loading: true });

    try {
      const response = await axios.get(API_URL, {
        params: {
          apikey: API_KEY,
          i: id,
          plot: "full"
        }
      });

      if (response.data.Response === "True") {
        setSelectedMovie(response.data);
      } else {
        setSelectedMovie(null);
        setError(response.data.Error || "Details not available.");
      }
    } catch {
      setSelectedMovie(null);
      setError("Unable to load movie details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const totalPages = Math.ceil(totalResults / 10);

  const displayedMovies =
    activeTab === "favorites" ? favorites : movies;

  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">
          <Film size={30} />
          <span>Movie<span className="highlight">Verse</span></span>
        </div>

        <div className="nav-links">
          <button
            className={activeTab === "home" ? "nav-active" : ""}
            onClick={() => setActiveTab("home")}
          >
            Home
          </button>

          <button
            className={activeTab === "favorites" ? "nav-active" : ""}
            onClick={() => setActiveTab("favorites")}
          >
            <Heart size={17} />
            Favorites ({favorites.length})
          </button>
        </div>
      </nav>

      {/* Hero section */}
      <header className="hero">
        <div className="hero-content">
          <span className="eyebrow">
            <Clapperboard size={16} /> YOUR CINEMATIC WORLD
          </span>

          <h1>
            Discover Your Next
            <span> Favourite Movie.</span>
          </h1>

          <p>
            Explore movies, discover amazing stories and
            save your favourite films in one place.
          </p>

          {activeTab === "home" && (
            <div className="search-box">
              <Search size={22} />
              <input
                type="text"
                placeholder="Search movies by title..."
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
              />
              {query && (
                <button
                  className="clear-btn"
                  onClick={() => handleSearch("")}
                  aria-label="Clear search"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="container">

        <div className="section-heading">
          <div>
            <span className="section-label">
              {activeTab === "favorites" ? "YOUR COLLECTION" : "EXPLORE"}
            </span>

            <h2>
              {activeTab === "favorites"
                ? "My Favorites"
                : query.trim().length >= 2
                ? "Search Results"
                : "Start Exploring"}
            </h2>
          </div>

          <span className="result-count">
            {activeTab === "favorites"
              ? `${favorites.length} saved`
              : `${totalResults} movies`}
          </span>
        </div>

        {activeTab === "home" && query.trim().length < 2 && (
          <div className="empty-state">
            <div className="empty-icon"><Search size={35} /></div>
            <h3>Find your next favourite movie</h3>
            <p>Enter at least 2 characters in the search box above.</p>
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Finding amazing movies...</p>
          </div>
        )}

        {!loading && error && activeTab === "home" && query.length >= 2 && (
          <div className="message error">{error}</div>
        )}

        {!loading && activeTab === "home" &&
          query.length >= 2 && !error && movies.length === 0 && (
          <div className="empty-state">
            <Film size={40} />
            <h3>No movies found</h3>
            <p>Try another movie title.</p>
          </div>
        )}

        {activeTab === "favorites" && favorites.length === 0 && (
          <div className="empty-state">
            <Heart size={40} />
            <h3>No favourites yet</h3>
            <p>Search for movies and click the heart icon to save them.</p>
            <button
              className="primary-btn"
              onClick={() => setActiveTab("home")}
            >
              Explore Movies
            </button>
          </div>
        )}

        {/* Movie cards */}
        <div className="movie-grid">
          {displayedMovies.map((movie) => (
            <div className="movie-card" key={movie.imdbID}>
              <div
                className="poster-wrap"
                onClick={() => openDetails(movie.imdbID)}
              >
                <img
                  src={
                    movie.Poster !== "N/A"
                      ? movie.Poster
                      : "https://placehold.co/300x450/17172b/ffffff?text=No+Poster"
                  }
                  alt={movie.Title}
                />

                <div className="poster-overlay">
                  <button className="view-btn">
                    <Play size={17} fill="currentColor" />
                    View Details
                  </button>
                </div>

                <span className="movie-type">
                  {movie.Type}
                </span>
              </div>

              <div className="movie-info">
                <h3>{movie.Title}</h3>
                <div className="movie-meta">
                  <span>{movie.Year}</span>
                  <button
                    className={`favorite-btn ${
                      isFavorite(movie.imdbID) ? "saved" : ""
                    }`}
                    onClick={() => toggleFavorite(movie)}
                    aria-label="Toggle favorite"
                  >
                    <Heart
                      size={19}
                      fill={
                        isFavorite(movie.imdbID)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {activeTab === "home" &&
          !loading &&
          movies.length > 0 &&
          totalPages > 1 && (
          <div className="pagination">
            <button
              disabled={page === 1}
              onClick={() => {
                setPage((p) => p - 1);
                window.scrollTo({ top: 350, behavior: "smooth" });
              }}
            >
              <ChevronLeft size={19} /> Previous
            </button>

            <span>Page {page} of {totalPages}</span>

            <button
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => p + 1);
                window.scrollTo({ top: 350, behavior: "smooth" });
              }}
            >
              Next <ChevronRight size={19} />
            </button>
          </div>
        )}
      </main>

      {/* Movie details modal */}
      {selectedMovie && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedMovie(null)}
        >
          <div
            className="movie-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedMovie(null)}
            >
              <X size={22} />
            </button>

            {detailsLoading || selectedMovie.loading ? (
              <div className="loading modal-loading">
                <div className="spinner"></div>
                <p>Loading movie details...</p>
              </div>
            ) : (
              <div className="details-layout">
                <img
                  className="details-poster"
                  src={
                    selectedMovie.Poster !== "N/A"
                      ? selectedMovie.Poster
                      : "https://placehold.co/300x450/17172b/ffffff?text=No+Poster"
                  }
                  alt={selectedMovie.Title}
                />

                <div className="details-content">
                  <span className="section-label">
                    {selectedMovie.Type}
                  </span>

                  <h2>{selectedMovie.Title}</h2>

                  <div className="details-meta">
                    <span>{selectedMovie.Year}</span>
                    <span>{selectedMovie.Runtime}</span>
                    <span>{selectedMovie.Rated}</span>
                  </div>

                  <div className="rating">
                    <Star size={21} fill="currentColor" />
                    <strong>{selectedMovie.imdbRating}</strong>
                    <span>/ 10 IMDb</span>
                  </div>

                  <p><strong>Genre:</strong> {selectedMovie.Genre}</p>
                  <p><strong>Director:</strong> {selectedMovie.Director}</p>
                  <p><strong>Actors:</strong> {selectedMovie.Actors}</p>
                  <p><strong>Released:</strong> {selectedMovie.Released}</p>

                  <h3>Storyline</h3>
                  <p className="plot">{selectedMovie.Plot}</p>

                  <button
                    className="primary-btn"
                    onClick={() => toggleFavorite({
                      imdbID: selectedMovie.imdbID,
                      Title: selectedMovie.Title,
                      Year: selectedMovie.Year,
                      Poster: selectedMovie.Poster,
                      Type: selectedMovie.Type
                    })}
                  >
                    <Heart
                      size={18}
                      fill={isFavorite(selectedMovie.imdbID)
                        ? "currentColor" : "none"}
                    />
                    {isFavorite(selectedMovie.imdbID)
                      ? "Remove from Favorites"
                      : "Add to Favorites"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer>
        <div className="logo footer-logo">
          <Film size={24} />
          <span>Movie<span className="highlight">Verse</span></span>
        </div>
        <p>Discover stories. Explore cinema. Enjoy movies.</p>
        <small>© 2026 MovieVerse | Powered by OMDb API</small>
      </footer>

    </div>
  );
}

export default App;
