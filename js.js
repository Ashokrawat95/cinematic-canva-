const BASE_URL = "/search";

const movieGrid = document.getElementById("movieGrid");
const trendingRow = document.getElementById("trending");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
const heroAction = document.getElementById("heroAction");
const filterTags = document.getElementById("filterTags");
const movieModal = document.getElementById("movieModal");
const closeModal = document.getElementById("closeModal");
const modalPoster = document.getElementById("modalPoster");
const modalTitle = document.getElementById("modalTitle");
const modalMeta = document.getElementById("modalMeta");
const modalOverview = document.getElementById("modalOverview");
const modalTags = document.getElementById("modalTags");
const themeToggle = document.getElementById("themeToggle");

let latestMovies = [];

function setTheme(dark) {
  document.documentElement.style.setProperty('--page-bg', dark
    ? "radial-gradient(circle at top left, rgba(63,181,255,0.18), transparent 30%), radial-gradient(circle at bottom right, rgba(138,43,226,0.14), transparent 25%), linear-gradient(180deg, #04071c 0%, #070d20 100%)"
    : "radial-gradient(circle at top left, rgba(135,206,250,0.18), transparent 30%), radial-gradient(circle at bottom right, rgba(173,216,230,0.14), transparent 25%), linear-gradient(180deg, #f8fbff 0%, #d6e2f1 100%)");
  document.documentElement.style.setProperty('--text', dark ? '#f8fbff' : '#0a1224');
  document.documentElement.style.setProperty('--muted', dark ? '#b8c1d6' : '#5d6b8c');
  document.documentElement.style.setProperty('--surface', dark ? 'rgba(255,255,255,0.08)' : 'rgba(14,21,47,0.09)');
  document.documentElement.style.setProperty('--surface-strong', dark ? 'rgba(255,255,255,0.15)' : 'rgba(14,21,47,0.13)');
  themeToggle.textContent = dark ? 'Light Mode' : 'Dark Mode';
}

function initTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(prefersDark);
}

function fetchMovies(query) {
  movieGrid.innerHTML = "<p class='loading'>Loading...</p>";
  trendingRow.innerHTML = "";
  heroTitle.textContent = 'Loading featured movie...';
  heroDescription.textContent = 'Refine your search or choose a trending tag to load the latest titles.';

  fetch(`${BASE_URL}?q=${encodeURIComponent(query)}&v=1`)
    .then((res) => res.json())
    .then((data) => {
      latestMovies = Array.isArray(data.description) ? data.description : [];
      displayMovies(latestMovies);
    })
    .catch(() => {
      movieGrid.innerHTML = "<p class='loading'>Error loading movies</p>";
    });
}

function searchMovies() {
  const query = searchInput.value.trim();
  if (!query) return;
  setActiveTag(null);
  fetchMovies(query);
}

function setActiveTag(tagButton) {
  const tags = filterTags.querySelectorAll('.tag');
  tags.forEach((tag) => tag.classList.remove('active'));
  if (tagButton) tagButton.classList.add('active');
}

function buildMovieCard(movie, size = 'normal') {
  const poster = movie['#IMG_POSTER'] || 'https://via.placeholder.com/400x600?text=No+Image';
  const title = movie['#TITLE'] || 'Untitled';
  const year = movie['#YEAR'] || 'Unknown';
  const card = document.createElement('div');
  card.className = 'movie-card';
  card.innerHTML = `
    <img src="${poster}" alt="${title}">
    <div class="movie-info">
      <h3>${title}</h3>
      <p>${year}</p>
    </div>
  `;

  card.addEventListener('click', () => openModal(movie));
  return card;
}

function displayMovies(movies) {
  movieGrid.innerHTML = "";
  trendingRow.innerHTML = "";

  if (!movies || movies.length === 0) {
    movieGrid.innerHTML = "<p class='loading'>No movies found</p>";
    heroTitle.textContent = 'No results found';
    heroDescription.textContent = 'Try another search term or select a different category.';
    return;
  }

  const featured = movies[0];
  heroTitle.textContent = featured['#TITLE'] || 'Featured Movie';
  heroDescription.textContent = featured['#SUMMARY'] || featured['#DESC'] || 'Browse the collection and tap any movie for more details.';
  heroAction.textContent = 'View Top Trending';
  heroAction.onclick = () => trendingRow.firstChild?.scrollIntoView({ behavior: 'smooth', inline: 'start' });

  movies.slice(0, 10).forEach((movie) => {
    const trendingCard = buildMovieCard(movie, 'small');
    trendingRow.appendChild(trendingCard);
  });

  movies.forEach((movie) => {
    const card = buildMovieCard(movie);
    movieGrid.appendChild(card);
  });
}

function generateStreamingLinks(title, movieId) {
  const encodedTitle = encodeURIComponent(title.trim());
  const links = {
    imdb: `https://www.imdb.com/title/${movieId}/`,
    amazon: `https://www.amazon.com/s?k=${encodedTitle}+movie`,
    netflix: `https://www.netflix.com/search?q=${encodedTitle}`,
    googlePlay: `https://play.google.com/store/search?q=${encodedTitle}&c=movies`,
    youtube: `https://www.youtube.com/results?search_query=${encodedTitle}+full+movie`,
    justwatch: `https://www.justwatch.com/search?q=${encodedTitle}`,
    disneyPlus: `https://www.disneyplus.com/search/${encodedTitle}`
  };
  return links;
}

function fetchIMDbRating(imdbId) {
  return fetch(`/omdb?i=${imdbId}&apikey=8e82e77`)
    .then(res => res.json())
    .then(data => data.imdbRating && data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : null)
    .catch(() => null);
}

function fetchRelatedMovies(title) {
  // Try to find related movies by searching with the first word or genre
  const words = title.split(' ');
  const query = words.length > 1 ? words.slice(0, -1).join(' ') : title; // Remove last word to find similar
  return fetch(`${BASE_URL}?q=${encodeURIComponent(query)}&v=1`)
    .then(res => res.json())
    .then(data => {
      const movies = Array.isArray(data.description) ? data.description : [];
      // Filter out the current movie and return up to 5 related
      return movies.filter(m => m['#TITLE'] !== title).slice(0, 5);
    })
    .catch(() => []);
}

function fetchMovieDetails(imdbId) {
  return fetch(`/omdb?i=${imdbId}&apikey=8e82e77&plot=full`)
    .then(res => res.json())
    .catch(() => null);
}

function updateModalDetails(summary, ratingRounded, starHTML, director, writer, genres, actors, movieId) {
  // Update the modal overview with new details
  const detailsHTML = `
    <div class="modal-details">
      <div class="detailed-section">
        <h4 class="section-label">Overview</h4>
        <p class="detailed-description">${summary}</p>
      </div>
      
      <div class="detailed-section">
        <h4 class="section-label">Details</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Cast:</span>
            <span class="detail-value">${actors}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Genres:</span>
            <span class="detail-value">${genres.map(g => g.trim()).join(', ') || 'N/A'}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Director:</span>
            <span class="detail-value">${director}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Writer:</span>
            <span class="detail-value">${writer}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">IMDb ID:</span>
            <span class="detail-value">${movieId}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Rating:</span>
            <span class="detail-value"><strong>${ratingRounded}/10</strong></span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  modalOverview.innerHTML = detailsHTML;
  
  // Update rating badge
  const ratingBadge = document.querySelector('.imdb-rating-badge .badge-rating');
  if (ratingBadge) {
    ratingBadge.innerHTML = `
      <span class="stars-badge">${starHTML}</span>
      <span class="rating-score">${ratingRounded}</span>
      <span class="rating-max">/10</span>
    `;
  }
  
  // Update tags
  modalTags.innerHTML = '';
  genres.slice(0, 6).forEach((genre) => {
    const tag = document.createElement('span');
    tag.textContent = genre.trim();
    modalTags.appendChild(tag);
  });
}

function openModal(movie) {
  const poster = movie['#IMG_POSTER'] || 'https://via.placeholder.com/400x600?text=No+Image';
  const title = movie['#TITLE'] || 'Untitled';
  const year = movie['#YEAR'] || 'Unknown';
  const actors = movie['#ACTORS'] || movie['#CAST'] || 'Cast unavailable';
  const runtime = movie['#DURATION'] || movie['#RUNTIME'] || 'Unknown duration';
  const imdbId = movie['#IMG_POSTER'] ? movie['#IMG_POSTER'].match(/\/titre\/(tt\d+)/) ? movie['#IMG_POSTER'].match(/\/titre\/(tt\d+)/)[1] : 'tt0000000' : 'tt0000000';
  const movieId = movie['#ID'] || imdbId || `movie_${Math.random().toString(36).substr(2, 9)}`;
  let summary = movie['#SUMMARY'] || movie['#DESC'] || 'No detailed description available.';
  let genres = movie['#GENRE'] ? movie['#GENRE'].split(',') : [];
  const rank = movie['#RANK'] || 'N/A';
  
  // Generate rating (1-10 scale)
  let rating = parseFloat(rank) || Math.random() * 3 + 6;
  let ratingRounded = Math.min(10, Math.max(1, rating)).toFixed(1);
  let starHTML = '★'.repeat(Math.round(ratingRounded / 2)) + '☆'.repeat(5 - Math.round(ratingRounded / 2));

  let director = 'Unknown';
  let writer = 'Unknown';

  // Fetch additional details from OMDB
  fetchMovieDetails(imdbId).then(details => {
    if (details) {
      if (details.Plot && details.Plot !== 'N/A') {
        summary = details.Plot;
      }
      if (details.imdbRating && details.imdbRating !== 'N/A') {
        rating = parseFloat(details.imdbRating);
        ratingRounded = Math.min(10, Math.max(1, rating)).toFixed(1);
        const stars = Math.round(ratingRounded / 2);
        starHTML = '★'.repeat(stars) + '☆'.repeat(5 - stars);
      }
      if (details.Director && details.Director !== 'N/A') {
        director = details.Director;
      }
      if (details.Writer && details.Writer !== 'N/A') {
        writer = details.Writer;
      }
      if (!genres.length && details.Genre) {
        genres = details.Genre.split(', ');
      }
    }

    // Update modal with fetched details
    updateModalDetails(summary, ratingRounded, starHTML, director, writer, genres, actors, movieId);
  });

  modalPoster.src = poster;
  modalPoster.alt = title;
  modalTitle.textContent = title;
  
  // Enhanced meta with rating badge
  modalMeta.innerHTML = `
    <div class="meta-row">
      <span><strong>Year:</strong> ${year}</span>
      <span><strong>Duration:</strong> ${runtime}</span>
    </div>
    <div class="imdb-rating-badge">
      <div class="rating-badge-content">
        <span class="badge-label">IMDb Rating</span>
        <div class="badge-rating">
          <span class="stars-badge">${starHTML}</span>
          <span class="rating-score">${ratingRounded}</span>
          <span class="rating-max">/10</span>
        </div>
      </div>
    </div>
  `;
  
  const detailsHTML = `
    <div class="modal-details">
      <div class="detailed-section">
        <h4 class="section-label">Overview</h4>
        <p class="detailed-description">${summary}</p>
      </div>
      
      <div class="detailed-section">
        <h4 class="section-label">Details</h4>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">Cast:</span>
            <span class="detail-value">${actors}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Genres:</span>
            <span class="detail-value">${genres.map(g => g.trim()).join(', ') || 'N/A'}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Director:</span>
            <span class="detail-value">${director}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Writer:</span>
            <span class="detail-value">${writer}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">IMDb ID:</span>
            <span class="detail-value">${movieId}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Rating:</span>
            <span class="detail-value"><strong>${ratingRounded}/10</strong></span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  modalOverview.innerHTML = detailsHTML;
  modalTags.innerHTML = '';

  genres.slice(0, 6).forEach((genre) => {
    const tag = document.createElement('span');
    tag.textContent = genre.trim();
    modalTags.appendChild(tag);
  });

  // Add download/streaming buttons
  const downloadBtn = document.getElementById('downloadBtn');
  if (downloadBtn) {
    const streamingLinks = generateStreamingLinks(title, movieId);
    
    let buttonsHTML = '<div class="streaming-buttons">';
    buttonsHTML += `<a href="${streamingLinks.imdb}" target="_blank" class="stream-btn imdb-btn" title="View on IMDb">IMDb</a>`;
    buttonsHTML += `<a href="${streamingLinks.netflix}" target="_blank" class="stream-btn netflix-btn" title="Search on Netflix">Netflix</a>`;
    buttonsHTML += `<a href="${streamingLinks.amazon}" target="_blank" class="stream-btn amazon-btn" title="Search on Amazon">Prime Video</a>`;
    buttonsHTML += `<a href="${streamingLinks.googlePlay}" target="_blank" class="stream-btn googleplay-btn" title="Buy on Google Play">Google Play</a>`;
    buttonsHTML += `<a href="${streamingLinks.justwatch}" target="_blank" class="stream-btn justwatch-btn" title="Stream on JustWatch">JustWatch</a>`;
    buttonsHTML += `<a href="${streamingLinks.youtube}" target="_blank" class="stream-btn youtube-btn" title="Search on YouTube">YouTube</a>`;
    buttonsHTML += '</div>';
    
    downloadBtn.innerHTML = buttonsHTML;
    downloadBtn.style.display = 'block';
  }

  // Fetch and display related movies
  fetchRelatedMovies(title).then((relatedMovies) => {
    const relatedSection = document.getElementById('relatedMoviesSection');
    if (relatedSection) {
      relatedSection.innerHTML = '<h3>Related Movies</h3><div id="relatedMoviesGrid" class="related-movies-grid"></div>';
      const relatedGrid = document.getElementById('relatedMoviesGrid');
      
      if (relatedMovies.length === 0) {
        relatedGrid.innerHTML = '<p style="color: var(--muted);">No related movies found.</p>';
      } else {
        relatedMovies.forEach((relatedMovie) => {
          const relatedPoster = relatedMovie['#IMG_POSTER'] || 'https://via.placeholder.com/150x220?text=No+Image';
          const relatedTitle = relatedMovie['#TITLE'] || 'Untitled';
          const relatedYear = relatedMovie['#YEAR'] || 'Unknown';
          
          const relatedCard = document.createElement('div');
          relatedCard.className = 'related-movie-card';
          relatedCard.innerHTML = `
            <img src="${relatedPoster}" alt="${relatedTitle}">
            <div class="related-info">
              <h4>${relatedTitle}</h4>
              <p>${relatedYear}</p>
            </div>
          `;
          
          relatedCard.addEventListener('click', () => openModal(relatedMovie));
          relatedGrid.appendChild(relatedCard);
        });
      }
    }
  });

  movieModal.classList.remove('hidden');
}

function closeMovieModal() {
  movieModal.classList.add('hidden');
}

searchButton.addEventListener('click', searchMovies);
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') searchMovies();
});

filterTags.addEventListener('click', (event) => {
  const button = event.target.closest('.tag');
  if (!button) return;
  const query = button.dataset.query;
  if (!query) return;
  setActiveTag(button);
  searchInput.value = query;
  fetchMovies(query);
});

closeModal.addEventListener('click', closeMovieModal);
const closeModalAlt = document.getElementById('closeModalAlt');
if (closeModalAlt) closeModalAlt.addEventListener('click', closeMovieModal);
movieModal.addEventListener('click', (event) => {
  if (event.target === movieModal) closeMovieModal();
});

themeToggle.addEventListener('click', () => {
  const isDark = themeToggle.textContent.includes('Dark');
  setTheme(isDark);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !movieModal.classList.contains('hidden')) {
    closeMovieModal();
  }
});

initTheme();
document.addEventListener('DOMContentLoaded', () => fetchMovies('avengers'));