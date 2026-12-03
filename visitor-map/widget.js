// SPDX-License-Identifier: MIT
const collector = "https://aiarchaea-public-reader-counts.yiyan-li.chatgpt.site/";
const widget = document.querySelector("[data-counter-page]");
const page = widget.dataset.counterPage;
const status = widget.querySelector(".visitor-status");
const retry = widget.querySelector(".visitor-retry");
const geography = widget.querySelector(".visitor-geography");
const svg = geography.querySelector("svg");
const scope = widget.querySelector("[data-period]");
const scopeText = scope.textContent;
const ns = "http://www.w3.org/2000/svg";
const numbers = new Intl.NumberFormat("en");
const regionNames = typeof Intl.DisplayNames === "function"
  ? new Intl.DisplayNames(["en"], { type: "region" })
  : null;
let stats = null;

function regionName(code) {
  if (code === "ZZ") return "Location unavailable";
  return regionNames?.of(code) || code;
}

function drawCounts() {
  if (!stats || geography.hidden) return;
  for (const path of svg.querySelectorAll("path[data-region]")) {
    const code = path.dataset.region;
    const views = stats.countries[code] || 0;
    path.classList.toggle("has-views", views > 0);
    path.querySelector("title").textContent = regionName(code) + " · " + numbers.format(views);
  }
  svg.setAttribute("aria-label", "World map of recorded page views. Counts are listed by country or region.");
  geography.querySelector("figcaption").hidden = false;
}

async function loadMap() {
  try {
    const response = await fetch(new URL("./world.json", import.meta.url));
    if (!response.ok) return;
    const map = await response.json();
    const shapes = document.createDocumentFragment();
    for (const [code, outline] of Object.entries(map.regions)) {
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", outline);
      path.setAttribute("fill-rule", "evenodd");
      if (/^[A-Z]{2}$/.test(code)) {
        path.dataset.region = code;
        path.append(document.createElementNS(ns, "title"));
      }
      shapes.append(path);
    }
    svg.setAttribute("viewBox", map.viewBox);
    svg.append(shapes);
    geography.hidden = false;
    drawCounts();
  } catch {
    // The same counts remain available in the table if the local map cannot load.
  }
}

function validate(data) {
  if (!data || data.page !== page || !Number.isSafeInteger(data.total) || data.total < 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data.since) || !Number.isFinite(Date.parse(data.since)) ||
      !data.countries || typeof data.countries !== "object" || Array.isArray(data.countries)) {
    throw new Error("Invalid totals");
  }
  let sum = 0;
  for (const [code, count] of Object.entries(data.countries)) {
    if (!/^[A-Z]{2}$/.test(code) || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Invalid location counts");
    }
    sum += count;
  }
  if (sum !== data.total) throw new Error("Incomplete totals");
  return data;
}

function showStats(data) {
  stats = data;
  const rows = Object.entries(data.countries).filter(([, count]) => count > 0);
  rows.sort(([a, av], [b, bv]) => bv - av || regionName(a).localeCompare(regionName(b), "en"));
  const grouped = rows.filter(([code]) => code !== "ZZ").length;
  widget.querySelector("[data-views]").textContent = numbers.format(data.total);
  widget.querySelector("[data-regions]").textContent = numbers.format(grouped);
  widget.querySelector("dl").hidden = false;
  const since = new Date(data.since + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
  });
  scope.textContent = scopeText + " since " + since;
  const tbody = widget.querySelector("tbody");
  tbody.replaceChildren();
  for (const [code, count] of rows) {
    const row = tbody.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = regionName(code);
    row.append(label);
    row.insertCell().textContent = numbers.format(count);
  }
  widget.querySelector(".visitor-breakdown").hidden = rows.length === 0;
  if (!data.total) {
    status.textContent = "No page views have been recorded yet.";
  } else if (!grouped) {
    status.textContent = "Location is unavailable for all recorded views.";
  } else {
    status.textContent = "";
  }
  drawCounts();
}

async function requestStats(countView) {
  const url = new URL(countView ? "view" : "stats", collector);
  url.searchParams.set("page", page);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: countView ? "POST" : "GET",
      credentials: "omit", referrerPolicy: "no-referrer",
      cache: "no-store", signal: controller.signal
    });
    if (!response.ok) throw new Error("Statistics request failed");
    return validate(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

async function refresh(countView) {
  status.textContent = "Loading page views…";
  retry.hidden = true;
  try {
    showStats(await requestStats(countView));
  } catch {
    // A failed response may follow a successful write. Only retry the read.
    if (countView) {
      await refresh(false);
      return;
    }
    status.textContent = "Page view statistics are temporarily unavailable.";
    retry.hidden = false;
  }
}

function startWhenVisible() {
  if (document.visibilityState !== "visible") return;
  document.removeEventListener("visibilitychange", startWhenVisible);
  const privacyRequested = navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack].some(value => value === "1" || value === "yes");
  const production = location.origin === "https://gauss1777.github.io";
  void refresh(production && !privacyRequested);
  void loadMap();
}

retry.addEventListener("click", () => refresh(false));
document.addEventListener("visibilitychange", startWhenVisible);
startWhenVisible();
