// ===== State =====
const FAV_KEY = "waterFavourites";
const LOCAL_KEY = "waterLocalRecords"; // records added or updated on this device
const THEME_KEY = "theme";

let allSources = [];                          // records from data.json + records added with the form
let favourites = loadFromStorage(FAV_KEY, []).map(String); // array of ids, kept as strings

// ===== Elements =====
const cardsEl = document.querySelector("#cards");
const summaryEl = document.querySelector("#summary");
const chartEl = document.querySelector("#chart");
const messageEl = document.querySelector("#message");
const searchEl = document.querySelector("#search");
const typeFilterEl = document.querySelector("#type-filter");
const sortEl = document.querySelector("#sort");
const favOnlyEl = document.querySelector("#fav-only");
const formEl = document.querySelector("#report-form");
const formTypeEl = document.querySelector("#f-type");
const formStatusEl = document.querySelector("#form-status");
const themeToggleEl = document.querySelector("#theme-toggle");

// ===== localStorage helpers =====
function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

const saveToStorage = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// ===== Loading data =====
async function loadSources() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const records = await response.json();
    allSources = mergeLocalRecords(records, loadFromStorage(LOCAL_KEY, []));
    fillTypeOptions();
    readFiltersFromUrl();
    update();
  } catch (error) {
    console.error("Could not load data.json:", error);
    showMessage("Sorry, the water data could not be loaded. Check your connection and refresh the page.", true);
  }
}

// A local record with the same id replaces the original; the rest are new.
function mergeLocalRecords(records, localRecords) {
  const updated = records.map((record) => localRecords.find(({ id }) => id === record.id) ?? record);
  const added = localRecords.filter(({ id }) => !records.some((record) => record.id === id));
  return [...updated, ...added];
}

// Today's date as YYYY-MM-DD in the user's own time zone (toISOString would give the UTC date).
function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// ===== Filtering, sorting =====
const getTypes = (sources) => [...new Set(sources.map(({ type }) => type))].sort();

function matchesSearch({ name, tole }, text) {
  const query = text.trim().toLowerCase();
  return `${name} ${tole}`.toLowerCase().includes(query);
}

const matchesType = ({ type }, selected) => selected === "all" || type === selected;

const isFavourite = (id) => favourites.includes(String(id));

function sortSources(sources, order) {
  const copy = [...sources];
  if (order === "price-asc") copy.sort((a, b) => a.pricePer20L - b.pricePer20L);
  if (order === "price-desc") copy.sort((a, b) => b.pricePer20L - a.pricePer20L);
  return copy;
}

function getVisibleSources() {
  const text = searchEl.value;
  const type = typeFilterEl.value;
  const favOnly = favOnlyEl.checked;
  const filtered = allSources.filter((source) =>
    matchesSearch(source, text) &&
    matchesType(source, type) &&
    (!favOnly || isFavourite(source.id))
  );
  return sortSources(filtered, sortEl.value);
}

// ===== Rendering =====
function qualityClass(quality) {
  if (quality === "Treated") return "q-treated";
  if (quality === "Boil before use") return "q-boil";
  return "q-unsafe";
}

const TYPE_IMAGES = {
  "Public tap": "type-public-tap",
  "Stone spout": "type-stone-spout",
  "Well": "type-well",
  "Tanker": "type-tanker",
  "Jar water": "type-jar-water",
  "Water ATM": "type-water-atm",
};

const imageFor = (type) => `images/${TYPE_IMAGES[type] ?? "type-public-tap"}.jpg`;

const formatPrice = (price) => (price === 0 ? "Free" : `Rs ${price}`);

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function createCard(source) {
  const { id, name, tole, type, daysPerWeek, hoursPerDay, pricePer20L, quality, lastChecked, isNew, isEdited } = source;
  const saved = isFavourite(id);
  const article = document.createElement("article");
  article.className = "card";
  article.dataset.id = id;
  article.innerHTML = `
    <img class="card-img" src="${imageFor(type)}" alt="Example of a ${escapeHtml(type.toLowerCase())}" width="800" height="600" loading="lazy">
    <div class="card-top">
      <h3>${escapeHtml(name)}</h3>
      <button class="fav-btn" type="button" data-action="favourite"
        aria-pressed="${saved}" aria-label="Save ${escapeHtml(name)}">${saved ? "★" : "☆"}</button>
    </div>
    <span class="tag ${isNew || isEdited ? "tag-new" : ""}">${escapeHtml(type)}${isNew ? " · added by you" : ""}${isEdited ? " · updated by you" : ""}</span>
    <dl>
      <dt>Tole</dt><dd>${escapeHtml(tole)}</dd>
      <dt>Open</dt><dd>${daysPerWeek} days a week, ${hoursPerDay} h a day</dd>
      <dt>Price (20 L)</dt><dd>${formatPrice(pricePer20L)}</dd>
      <dt>Quality</dt><dd class="${qualityClass(quality)}">${escapeHtml(quality)}</dd>
      <dt>Checked</dt><dd><time datetime="${escapeHtml(lastChecked)}">${escapeHtml(lastChecked)}</time></dd>
    </dl>
    <button class="edit-btn" type="button" data-action="edit">Update this source</button>`;
  return article;
}

function renderCards(sources) {
  cardsEl.replaceChildren(...sources.map(createCard));
}

function calculateSummary(sources) {
  return sources.reduce(
    (totals, { pricePer20L, quality, daysPerWeek }) => ({
      count: totals.count + 1,
      free: totals.free + (pricePer20L === 0 ? 1 : 0),
      safe: totals.safe + (quality === "Treated" ? 1 : 0),
      daily: totals.daily + (daysPerWeek === 7 ? 1 : 0),
      paidTotal: totals.paidTotal + pricePer20L,
      paidCount: totals.paidCount + (pricePer20L > 0 ? 1 : 0),
    }),
    { count: 0, free: 0, safe: 0, daily: 0, paidTotal: 0, paidCount: 0 }
  );
}

function renderSummary(sources) {
  const { count, free, safe, daily, paidTotal, paidCount } = calculateSummary(sources);
  const averagePaid = paidCount ? Math.round(paidTotal / paidCount) : 0;
  summaryEl.innerHTML = `
    <div class="stat"><b>${count}</b><span>sources shown</span></div>
    <div class="stat"><b>${safe} of ${count}</b><span>treated and safe to drink</span></div>
    <div class="stat"><b>${free}</b><span>free sources</span></div>
    <div class="stat"><b>Rs ${averagePaid}</b><span>average price for 20 L where you pay</span></div>
    <div class="stat"><b>${daily} of ${count}</b><span>open every day of the week</span></div>`;
}

function renderChart(sources) {
  const maxPrice = Math.max(1, ...sources.map(({ pricePer20L }) => pricePer20L));
  const rows = sources.map(({ name, pricePer20L }) => `
    <div class="bar-row">
      <span class="bar-label" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
      <div class="bar-track" role="img" aria-label="${escapeHtml(name)}: ${formatPrice(pricePer20L)}">
        <div class="bar-fill" style="width:${(pricePer20L / maxPrice) * 100}%"></div>
      </div>
      <span>${pricePer20L}</span>
    </div>`);
  chartEl.innerHTML = rows.join("");
}

function showMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.hidden = false;
  messageEl.classList.toggle("is-error", isError);
}

const hideMessage = () => { messageEl.hidden = true; };

function update() {
  const visible = getVisibleSources();
  renderCards(visible);
  renderSummary(visible);
  renderChart(visible);
  if (visible.length === 0) {
    showMessage("No water source matches your search. Try another word or choose All types.");
  } else {
    hideMessage();
  }
  writeFiltersToUrl();
}

// ===== Type options =====
function fillTypeOptions() {
  const options = getTypes(allSources).map((type) => new Option(type, type));
  typeFilterEl.append(...options);
  formTypeEl.append(...options.map((option) => option.cloneNode(true)));
}

// ===== Share filters through the URL =====
function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  if (type && getTypes(allSources).includes(type)) typeFilterEl.value = type;
  searchEl.value = params.get("q") ?? "";
  if (["price-asc", "price-desc"].includes(params.get("sort"))) sortEl.value = params.get("sort");
}

function writeFiltersToUrl() {
  const params = new URLSearchParams();
  if (searchEl.value.trim()) params.set("q", searchEl.value.trim());
  if (typeFilterEl.value !== "all") params.set("type", typeFilterEl.value);
  if (sortEl.value !== "none") params.set("sort", sortEl.value);
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
}

// ===== Favourites (event delegation: one listener for all cards) =====
function toggleFavourite(id) {
  favourites = isFavourite(id) ? favourites.filter((favId) => favId !== id) : [...favourites, id];
  saveToStorage(FAV_KEY, favourites);
  update();
}

cardsEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = button.closest(".card").dataset.id; // dataset values are always strings
  if (button.dataset.action === "favourite") {
    toggleFavourite(id);
    // keep keyboard focus on the same button after re-render
    cardsEl.querySelector(`.card[data-id="${id}"] .fav-btn`)?.focus();
  }
  if (button.dataset.action === "edit") startEditing(id);
});

// ===== Report form with validation =====
let editingId = null; // null = adding a new source, otherwise the id being updated
const formTitleEl = document.querySelector("#report-title");
const submitBtnEl = formEl.querySelector("button[type='submit']");
const cancelBtnEl = document.querySelector("#cancel-edit");

function startEditing(id) {
  const source = allSources.find((s) => String(s.id) === id);
  editingId = id;
  Object.entries(source).forEach(([field, value]) => {
    if (formEl.elements[field]) formEl.elements[field].value = value;
  });
  formTitleEl.textContent = `Update: ${source.name}`;
  submitBtnEl.textContent = "Save update";
  cancelBtnEl.hidden = false;
  formStatusEl.textContent = "";
  document.querySelector("#report").scrollIntoView();
  formEl.elements.name.focus();
}

function stopEditing() {
  editingId = null;
  formEl.reset();
  showFormErrors({});
  formTitleEl.textContent = "Report a new water source";
  submitBtnEl.textContent = "Add water source";
  cancelBtnEl.hidden = true;
}

cancelBtnEl.addEventListener("click", stopEditing);
function validateForm(values) {
  const errors = {};
  const { name, tole, type, daysPerWeek, hoursPerDay, pricePer20L, quality, lastChecked } = values;
  const today = todayLocal();

  if (name.trim().length < 3) errors.name = "Write a name with at least 3 letters.";
  else if (allSources.some((s) => String(s.id) !== editingId && s.name.toLowerCase() === name.trim().toLowerCase())) errors.name = "This source is already on the list.";
  if (!tole.trim()) errors.tole = "Write the tole where this source is.";
  if (!type) errors.type = "Choose a type.";
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) errors.daysPerWeek = "Days must be a whole number from 1 to 7.";
  if (!Number.isInteger(hoursPerDay) || hoursPerDay < 1 || hoursPerDay > 24) errors.hoursPerDay = "Hours must be a whole number from 1 to 24.";
  if (!Number.isFinite(pricePer20L) || pricePer20L < 0 || pricePer20L > 500) errors.pricePer20L = "Price must be from 0 to 500 rupees.";
  if (!quality) errors.quality = "Choose the water quality.";
  if (!lastChecked) errors.lastChecked = "Choose the date you checked.";
  else if (lastChecked > today) errors.lastChecked = "The date cannot be in the future.";
  return errors;
}

function readForm() {
  const data = new FormData(formEl);
  const numberOrNaN = (field) => (data.get(field) === "" ? NaN : Number(data.get(field)));
  return {
    name: data.get("name"),
    tole: data.get("tole"),
    type: data.get("type"),
    daysPerWeek: numberOrNaN("daysPerWeek"),
    hoursPerDay: numberOrNaN("hoursPerDay"),
    pricePer20L: numberOrNaN("pricePer20L"),
    quality: data.get("quality"),
    lastChecked: data.get("lastChecked"),
  };
}

function showFormErrors(errors) {
  formEl.querySelectorAll("[name]").forEach((input) => {
    const message = errors[input.name] ?? "";
    document.querySelector(`#${input.id}-err`).textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  });
}

function saveLocalRecord(record) {
  const localRecords = loadFromStorage(LOCAL_KEY, []).filter(({ id }) => id !== record.id);
  saveToStorage(LOCAL_KEY, [...localRecords, record]);
}

function addSource(values) {
  // A text id like "local-1734312000000" can never clash with the number ids in data.json.
  const newSource = { ...values, id: `local-${Date.now()}`, isNew: true };
  allSources = [...allSources, newSource];
  saveLocalRecord(newSource);
  return newSource;
}

function updateSource(values) {
  const old = allSources.find(({ id }) => String(id) === editingId);
  const updated = { ...old, ...values, isEdited: !old.isNew };
  allSources = allSources.map((source) => (source === old ? updated : source));
  saveLocalRecord(updated);
  return updated;
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = readForm();
  const errors = validateForm(values);
  showFormErrors(errors);
  const firstError = Object.keys(errors)[0];
  if (firstError) {
    formStatusEl.textContent = "";
    formEl.querySelector(`[name="${firstError}"]`).focus();
    return;
  }
  const cleanValues = { ...values, name: values.name.trim(), tole: values.tole.trim() };
  const wasEditing = editingId !== null;
  const { name } = wasEditing ? updateSource(cleanValues) : addSource(cleanValues);
  stopEditing();
  formStatusEl.textContent = wasEditing ? `Thank you! "${name}" was updated.` : `Thank you! "${name}" was added to the list.`;
  update();
});

// ===== Controls =====
searchEl.addEventListener("input", update);
typeFilterEl.addEventListener("change", update);
sortEl.addEventListener("change", update);
favOnlyEl.addEventListener("change", update);
document.querySelector("#controls").addEventListener("submit", (event) => event.preventDefault());

// ===== Dark mode =====
function applyTheme(isDark) {
  document.documentElement.classList.toggle("dark", isDark);
  themeToggleEl.setAttribute("aria-pressed", String(isDark));
  themeToggleEl.textContent = isDark ? "Light mode" : "Dark mode";
}

themeToggleEl.addEventListener("click", () => {
  const isDark = !document.documentElement.classList.contains("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  applyTheme(isDark);
});

// ===== Start =====
applyTheme(localStorage.getItem(THEME_KEY) === "dark");
document.querySelector("#f-date").max = todayLocal();
loadSources();
