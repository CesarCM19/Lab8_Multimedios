import { getShowData, getEpisodeList, searchShows } from "./services/tvmaze.js";

/* ===========================
   DOM REFERENCES
=========================== */
const $content    = document.getElementById("content");
const $landing    = document.getElementById("landing");
const $loading    = document.getElementById("loading");
const $errorState = document.getElementById("error-state");
const $errorMsg   = document.getElementById("error-msg");
const $searchForm = document.getElementById("search-form");
const $searchInput = document.getElementById("search-input");
const $searchResults = document.getElementById("search-results");

/* ===========================
   STATE
=========================== */
let searchDebounce = null;

/* ===========================
   UI STATE HELPERS
=========================== */
const showState = (state) => {
  $content.hidden    = state !== "content";
  $landing.hidden    = state !== "landing";
  $loading.hidden    = state !== "loading";
  $errorState.hidden = state !== "error";
};

const showError = (msg) => {
  $errorMsg.textContent = msg;
  showState("error");
};

/* ===========================
   HTML BUILDERS
=========================== */

/**
 * Converts a rating (0-10 float or null) to an integer class index.
 */
const ratingClass = (rating) => {
  if (!rating) return 0;
  return Math.min(10, Math.max(0, Math.round(rating)));
};

/**
 * Creates HTML for a single episode cell.
 */
const createEpisodeHTML = (episode) => {
  const rc = ratingClass(episode.rating);
  const label = episode.rating ? episode.rating.toFixed(1) : "–";
  return `<div
    class="episode episode-${episode.number} rating-${rc}"
    title="E${String(episode.number).padStart(2, "0")} · ${episode.name ?? ""} · ${label}"
  >${episode.number}</div>`;
};

/**
 * Creates HTML for a full season row.
 */
const createSeasonHTML = (data, number) => {
  const episodes = data.map(createEpisodeHTML).join("");
  return `<article class="season">
    <header class="season-header">T${String(number).padStart(2, "0")}</header>
    ${episodes}
  </article>`;
};

/**
 * Creates HTML for the show header.
 */
const createHeaderHTML = (show) => {
  const rating = show.rating?.average
    ? `<span class="show-rating">⭐ ${show.rating.average}</span>`
    : "";

  const badges = [show.status, show.premiered?.slice(0, 4), show.network]
    .filter(Boolean)
    .map(b => `<span class="show-badge">${b}</span>`)
    .join("");

  const genres = (show.genres ?? [])
    .map(g => `<span class="genre-tag">${g}</span>`)
    .join("");

  return `
    <img class="poster" src="${show.image}" alt="${show.name}" />
    <div class="show-info">
      <h1>${show.name}</h1>
      <div class="show-meta">
        ${rating}
        ${badges}
      </div>
      ${genres ? `<div class="show-genres">${genres}</div>` : ""}
    </div>
  `;
};

/**
 * Renders a colour legend below the title.
 */
const createLegendHTML = () => {
  const steps = [
    { r: 0,  label: "Sin datos" },
    { r: 3,  label: "3" },
    { r: 6,  label: "6" },
    { r: 7,  label: "7" },
    { r: 8,  label: "8" },
    { r: 9,  label: "9" },
    { r: 10, label: "10" },
  ];
  const items = steps.map(s =>
    `<span class="legend-item rating-${s.r}" title="${s.label}" style="position:relative"></span>`
  ).join("");
  return `<div class="legend"><span class="legend-label">Valoración:</span>${items}</div>`;
};

/* ===========================
   LOAD SHOW
=========================== */
const loadShow = async (id) => {
  closeSearchResults();
  showState("loading");

  try {
    const [show, seasons] = await Promise.all([
      getShowData(id),
      getEpisodeList(id)
    ]);

    /* Header */
    const $header = $content.querySelector("header");
    $header.innerHTML = createHeaderHTML(show);

    /* Episodes */
    const $episodes = $content.querySelector(".episodes");
    const list = Object.values(seasons).map((season, index) =>
      createSeasonHTML(season, index + 1)
    );
    $episodes.innerHTML = createLegendHTML() + list.join("");

    showState("content");
  } catch (err) {
    console.error(err);
    showError("No se pudo cargar la serie. Intenta de nuevo.");
  }
};

/* ===========================
   SEARCH
=========================== */
const renderSearchResults = (results) => {
  if (!results.length) {
    $searchResults.innerHTML = `<p class="search-empty">No se encontraron resultados.</p>`;
    $searchResults.hidden = false;
    return;
  }

  const items = results.slice(0, 8).map(show => {
    const rating = show.rating?.average ?? "–";
    const year   = show.premiered?.slice(0, 4) ?? "";
    return `<div class="search-result-item" data-id="${show.id}">
      <img class="result-thumb" src="${show.image}" alt="${show.name}" loading="lazy" />
      <div class="result-info">
        <div class="result-name">${show.name}</div>
        <div class="result-meta">${year}${show.genres?.length ? ` · ${show.genres[0]}` : ""}</div>
      </div>
      <span class="result-rating">★ ${rating}</span>
    </div>`;
  }).join("");

  $searchResults.innerHTML = items;
  $searchResults.hidden = false;
};

const closeSearchResults = () => {
  $searchResults.hidden = true;
  $searchResults.innerHTML = "";
};

/* Search input (debounced live search) */
$searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  const query = $searchInput.value.trim();

  if (!query) { closeSearchResults(); return; }

  searchDebounce = setTimeout(async () => {
    try {
      const results = await searchShows(query);
      renderSearchResults(results);
    } catch {
      closeSearchResults();
    }
  }, 350);
});

/* Search form submit */
$searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const query = $searchInput.value.trim();
  if (!query) return;

  try {
    const results = await searchShows(query);
    if (results.length) {
      await loadShow(results[0].id);
      $searchInput.value = "";
    } else {
      renderSearchResults([]);
    }
  } catch {
    showError("Error al buscar. Intenta de nuevo.");
  }
});

/* Click on result item */
$searchResults.addEventListener("click", async (e) => {
  const item = e.target.closest(".search-result-item");
  if (!item) return;
  $searchInput.value = "";
  await loadShow(item.dataset.id);
});

/* Close results when clicking outside */
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-form") && !e.target.closest(".search-results")) {
    closeSearchResults();
  }
});

/* ===========================
   FEATURED CHIPS
=========================== */
document.querySelectorAll(".chip").forEach(chip => {
  chip.addEventListener("click", () => loadShow(chip.dataset.id));
});

/* ===========================
   INITIAL STATE
=========================== */
showState("landing");