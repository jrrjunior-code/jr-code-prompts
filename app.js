"use strict";

const catalog = window.bananaCatalog;
const byId = (id) => document.getElementById(id);
const number = new Intl.NumberFormat("pt-BR");

const categoryLabels = {
  "3D Render": "Renderização 3D", "3D render": "Renderização 3D", "Abstract": "Abstrato",
  "Anime": "Anime", "Arabic": "Árabe", "Architecture": "Arquitetura", "Business": "Negócios",
  "Cartoon": "Desenho animado", "Cinematic": "Cinematográfico", "Concept art": "Arte conceitual",
  "Corporate": "Corporativo", "Cyberpunk": "Cyberpunk", "Dark / Moody": "Sombrio / Atmosférico",
  "Elegant": "Elegante", "English": "Inglês", "Fantasy": "Fantasia", "Fashion": "Moda",
  "Flat Design": "Design plano", "French": "Francês", "GIF": "GIF", "Glitch": "Efeito glitch",
  "Grunge": "Grunge", "Infographic": "Infográfico", "Landscape": "Paisagem", "Logo": "Logotipo",
  "Minimalist": "Minimalista", "Modern": "Moderno", "Neon": "Neon", "Oil Painting": "Pintura a óleo",
  "Photography": "Fotografia", "Portrait": "Retrato", "Portuguese": "Português", "Product": "Produto",
  "Product / Poster": "Produto / Pôster", "Realistic": "Realista", "Retro / Vintage": "Retrô / Vintage",
  "Sci-Fi": "Ficção científica", "Sci-fi": "Ficção científica", "Sem categoria": "Sem categoria",
  "Sketch / Line Art": "Esboço / Arte linear", "Spanish": "Espanhol", "Surreal": "Surreal",
  "SVG": "SVG", "Vector": "Vetorial", "Vibrant / Colorful": "Vibrante / Colorido",
  "Watercolor": "Aquarela", "WorldCup": "Copa do Mundo",
};
const labelFor = (tag) => categoryLabels[tag] || tag;
const localized = window.bananaPortuguese;

const normalize = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const sources = {banana: "Banana Prompts", aivideoweb: "AI VideoWeb", youmind: "YouMind", editorial: "JR Code"};
const modelNames = new Map([
  ["nanobanana", "Nano Banana"], ["nanobananapro", "Nano Banana Pro"],
  ["nanobanana2", "Nano Banana 2"], ["nanobanana2.1", "Nano Banana 2.1"],
  ["gemini", "Gemini"], ["geminiai", "Gemini"], ["chatgpt", "ChatGPT"], ["gptimage", "GPT Image"],
]);
const modelLabel = (raw) => modelNames.get(normalize(raw).replace(/[\s-]+/g, "")) || raw || "Não informado";

const entries = Object.entries(catalog.prompts).map(([key, entry]) => {
  const [title, preview] = localized[key] || [];
  const labels = [...new Set(entry.categorias.map(labelFor))];
  const displayTitle = title || (labels[0] === "Sem categoria" ? "Prompt de imagem" : "Prompt de imagem · " + labels[0]);
  const source = entry.origem || "banana";
  const model = modelLabel(entry.modelo?.trim() || "");
  const reference = entry.referencia === true ? "required" : entry.referencia === false ? "optional" : "unknown";
  return {
    ...entry, key, labels, displayTitle, preview, source, model, reference,
    titleIndex: normalize([displayTitle, entry.titulo].join(" ")),
    categoryIndex: normalize([...entry.categorias, ...labels].join(" ")),
    detailIndex: normalize([preview, entry.autor, model, sources[source]].join(" ")),
    promptIndex: normalize(entry.prompt || ""),
  };
});
const category = byId("category");
const model = byId("model");
const source = byId("source");
const reference = byId("reference");
const search = byId("search");
const params = new URLSearchParams(location.search);
const dialog = byId("image-dialog");
const fullImage = byId("full-image");
const imageStatus = byId("image-status");
const size = 50;
let currentPage = 1;
let toastTimer;
let searchTimer;

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

async function copyPrompt(text, button) {
  let success = false;
  try {
    await navigator.clipboard.writeText(text);
    success = true;
  } catch {
    const selection = element("textarea");
    selection.value = text;
    selection.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.append(selection);
    selection.select();
    try {
      success = document.execCommand("copy");
    } catch {
      success = false;
    } finally {
      selection.remove();
      button.focus();
    }
  }
  byId("toast").textContent = success ? "Prompt copiado." : "Não foi possível copiar. Consulte o original.";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { byId("toast").textContent = ""; }, 3200);
}

function showImage(entry, url) {
  byId("image-title").textContent = entry.displayTitle;
  fullImage.alt = entry.displayTitle;
  fullImage.hidden = true;
  imageStatus.textContent = "Carregando imagem…";
  dialog.showModal();
  fullImage.src = url;
}

fullImage.addEventListener("load", () => {
  fullImage.hidden = false;
  imageStatus.textContent = "";
});
fullImage.addEventListener("error", () => {
  fullImage.hidden = true;
  imageStatus.textContent = "Não foi possível carregar a imagem.";
});
dialog.addEventListener("close", () => { fullImage.removeAttribute("src"); });
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

function renderMedia(entry, index) {
  const frame = element("figure", "card-media");
  const source = window.bananaImages[entry.key];
  if (!source) return frame;

  const button = element("button", "media-button");
  button.type = "button";
  button.setAttribute("aria-label", "Ampliar imagem: " + entry.displayTitle);
  button.addEventListener("click", () => showImage(entry, source));
  const image = element("img");
  image.alt = "";
  image.loading = index < 3 ? "eager" : "lazy";
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  const variant = (width) => {
    const url = new URL(source);
    url.searchParams.set("w", width);
    url.searchParams.set("q", "75");
    return url.href;
  };
  if (new URL(source).hostname === "cdn.bananaprompts.xyz") {
    image.sizes = "(max-width: 570px) calc(100vw - 28px), (max-width: 900px) 47vw, (max-width: 1268px) 32vw, 400px";
    image.srcset = [384, 640, 828].map((width) => `${variant(width)} ${width}w`).join(", ");
    image.src = variant(640);
  } else {
    image.src = source;
  }
  image.addEventListener("error", () => {
    if (image.hasAttribute("srcset")) {
      image.removeAttribute("srcset");
      image.src = source;
    } else {
      image.hidden = true;
      button.disabled = true;
    }
  });
  button.append(image, element("span", "zoom-label", "Ampliar"));
  frame.append(button);
  return frame;
}

function renderCard(entry, index) {
  const card = element("article", "card");
  const body = element("div", "card-content");
  const tags = element("div", "tags");
  entry.labels.slice(0, 3).forEach((tag) => tags.append(element("span", "tag", tag)));
  const meta = [entry.autor, entry.origem === "youmind" ? "YouMind" : "", entry.modelo ? entry.model : "", entry.referencia ? "Requer imagem de referência" : ""]
    .filter(Boolean).join(" · ");
  body.append(tags, element("h2", "", entry.displayTitle));
  if (meta) body.append(element("p", "meta", meta));
  body.append(element("p", "excerpt", entry.preview || (entry.prompt ? "Texto integral disponível pelo botão Copiar prompt." : entry.premium ? "Prompt premium. Disponível no site original." : "Texto indisponível.")));

  const actions = element("div", "actions");
  if (entry.prompt) {
    const copy = element("button", "copy", "Copiar prompt");
    copy.type = "button";
    copy.setAttribute("aria-label", "Copiar prompt: " + (entry.displayTitle));
    copy.addEventListener("click", () => copyPrompt(entry.prompt, copy));
    actions.append(copy);
  }
  if (entry.url) {
    const original = element("a", "original", "Ver original");
    original.href = entry.url;
    original.target = "_blank";
    original.rel = "noopener noreferrer";
    actions.append(original);
  }
  body.append(actions);
  if (entry.origem !== "editorial" || window.bananaImages[entry.key]) {
    card.append(renderMedia(entry, index));
  }
  card.append(body);
  return card;
}

const filters = [category, model, source, reference];
const stopWords = new Set(["a", "as", "com", "da", "das", "de", "do", "dos", "e", "em", "o", "os", "para"]);

function searchScore(entry, query, terms) {
  let score = entry.titleIndex.includes(query) ? 28 : entry.categoryIndex.includes(query) ? 14 : 0;
  for (const term of terms) {
    if (entry.titleIndex.includes(term)) score += 12;
    else if (entry.categoryIndex.includes(term)) score += 7;
    else if (entry.detailIndex.includes(term)) score += 4;
    else if (entry.promptIndex.includes(term)) score += 1;
    else return -1;
  }
  return score;
}

function render() {
  const query = normalize(search.value).trim().replace(/\s+/g, " ");
  const words = query.split(" ").filter(Boolean);
  const meaningful = words.filter((word) => !stopWords.has(word));
  const terms = [...new Set(meaningful.length ? meaningful : words)];
  let filtered = entries.filter((entry) =>
    (!source.value || entry.source === source.value) &&
    (!model.value || entry.model === model.value) &&
    (!reference.value || entry.reference === reference.value) &&
    (!category.value || entry.labels.includes(category.value)));
  if (terms.length) {
    filtered = filtered.map((entry) => ({ entry, score: searchScore(entry, query, terms) }))
      .filter(({score}) => score >= 0)
      .sort((a, b) => b.score - a.score)
      .map(({entry}) => entry);
  }
  byId("reset").hidden = !search.value && filters.every((filter) => !filter.value);
  const max = Math.max(1, Math.ceil(filtered.length / size));
  currentPage = Math.min(currentPage, max);
  const offset = (currentPage - 1) * size;
  byId("grid").replaceChildren(...filtered.slice(offset, offset + size).map(renderCard));
  byId("result").textContent = filtered.length
    ? `${number.format(filtered.length)} ${filtered.length === 1 ? "resultado" : "resultados"}`
    : "Nenhum prompt encontrado. Tente outra busca ou limpe os filtros.";
  byId("page").textContent = `Página ${currentPage} de ${max}`;
  byId("pagination").hidden = max === 1;
  byId("pagination").style.display = max === 1 ? "none" : "";
  byId("prev").disabled = currentPage === 1;
  byId("next").disabled = currentPage === max;
  for (const chip of byId("chips").children) {
    chip.setAttribute("aria-pressed", String(chip.value === category.value));
  }
}

const counts = new Map();
for (const entry of entries) {
  for (const label of entry.labels) counts.set(label, (counts.get(label) || 0) + 1);
}
const categories = [...counts].sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
for (const [label, count] of categories) {
  category.add(new Option(`${label} (${number.format(count)})`, label));
}
for (const name of [...new Set(entries.map((entry) => entry.model))].sort((a, b) => a.localeCompare(b, "pt-BR"))) {
  model.add(new Option(name, name));
}
for (const [value, label] of Object.entries(sources)) {
  source.add(new Option(label, value));
}

const frequent = categories.filter(([tag]) => tag !== "Sem categoria")
  .sort((a, b) => b[1] - a[1]).slice(0, 6);
for (const [tag] of [["", []], ...frequent]) {
  const chip = element("button", "chip", tag || "Todas");
  chip.type = "button";
  chip.value = tag;
  chip.addEventListener("click", () => {
    category.value = tag;
    currentPage = 1;
    render();
  });
  byId("chips").append(chip);
}

byId("summary").textContent = `${number.format(catalog.estatisticas.textos_disponiveis)} prompts para copiar · ${number.format(categories.length)} categorias`;
search.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { currentPage = 1; render(); }, 130);
});
function applyFilters() {
  currentPage = 1;
  render();
}
for (const filter of filters) filter.addEventListener("change", applyFilters);
byId("reset").addEventListener("click", () => {
  search.value = "";
  for (const filter of filters) filter.value = "";
  applyFilters();
  search.focus();
});
for (const [id, step] of [["prev", -1], ["next", 1]]) {
  byId(id).addEventListener("click", () => {
    currentPage += step;
    render();
    byId("result").scrollIntoView({ block: "start" });
  });
}
const initialSource = params.get("colecao") === "youmind" ? "youmind" : params.get("fonte");
if (Object.hasOwn(sources, initialSource)) source.value = initialSource;
search.value = params.get("busca") || "";
render();
