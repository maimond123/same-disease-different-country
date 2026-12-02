// Everything on the page except the map: scroll reveals, the 300 million
// counter, the waffle, the bar charts, the sources list, and section navigation
// (dots on the right, arrow keys / Page Up / Page Down for presenting).

const PRICE_COUNTRIES = ["840", "076", "356", "231"]; // United States, Brazil, India, Ethiopia
const STUDY_GROUPS = ["Low income", "Middle income", "High income"]; // order of STATS.orphan_by_income.value

function barChart(el, rows, max, format) {
  el.innerHTML = rows.map((r) => {
    const pct = (100 * r.value) / max;
    const fill = r.value > 0 ? `<div class="bar-fill" style="width:${pct}%"></div>` : '<div class="bar-zero"></div>';
    return `<div class="bar-row" title="${r.label}: ${format(r.value)}">
      <span class="bar-label">${r.label}${r.note ? `<small>${r.note}</small>` : ""}</span>
      <div class="bar-track">${fill}<span class="bar-value" style="left:${pct}%">${format(r.value)}</span></div>
    </div>`;
  }).join("");
}

function drawCharts() {
  const studyValues = STATS.orphan_by_income.value.split(";").map(Number);
  barChart(document.getElementById("income-bars"),
    STUDY_GROUPS.map((label, i) => ({ label, value: studyValues[i] })), 100, (v) => `${v}%`);

  const screened = INCOME_SUMMARY.filter((g) => g.screening.n > 0)
    .map((g) => ({ label: g.income, note: `n = ${g.screening.n}`, value: g.screening.pct }));
  barChart(document.getElementById("screening-bars"), screened, 100, (v) => `${v}%`);

  const priceRows = PRICE_COUNTRIES.map((id) => ({ label: COUNTRIES[id].name, value: COUNTRIES[id].years_of_income }));
  const maxYears = Math.max(...priceRows.map((r) => r.value));
  // Leave room on the right for the longest bar's label.
  barChart(document.getElementById("price-bars"), priceRows, maxYears * 1.25, (v) => `${Math.round(v).toLocaleString()} years`);

  const waffle = document.getElementById("waffle");
  waffle.innerHTML = Array.from({ length: 100 }, (_, i) => `<i class="${i < 5 ? "on" : ""}"></i>`).join("");
}

function link(text, url) {
  const a = document.createElement("a");
  a.href = url; a.target = "_blank"; a.rel = "noopener"; a.textContent = text;
  return a;
}

function drawSources() {
  const statList = document.getElementById("stat-sources");
  const seen = new Set();
  for (const stat of Object.values(STATS)) {
    if (seen.has(stat.source_url)) continue;
    seen.add(stat.source_url);
    const li = document.createElement("li");
    li.append(link(stat.source, stat.source_url));
    statList.append(li);
  }

  const bySource = new Map();
  for (const c of Object.values(COUNTRIES)) {
    for (const src of Object.values(c.sources)) {
      if (src && !bySource.has(src.url)) bySource.set(src.url, src.text || src.url);
    }
  }
  const list = document.getElementById("dataset-sources");
  [...bySource].sort((a, b) => a[1].localeCompare(b[1])).forEach(([url, text]) => {
    const li = document.createElement("li");
    li.append(link(text, url));
    list.append(li);
  });
  document.getElementById("dataset-source-count").textContent = bySource.size;
}

function runCounter(el) {
  const target = Number(el.dataset.target);
  const start = performance.now();
  const duration = 1600;
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function watchReveals() {
  const counter = document.getElementById("counter");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("visible");
      if (entry.target.contains(counter)) runCounter(counter);
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.3 });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

function setUpNavigation() {
  const sections = [...document.querySelectorAll(".screen")];
  const nav = document.querySelector(".dots");
  const dots = sections.map((s) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", s.dataset.label);
    b.title = s.dataset.label;
    b.addEventListener("click", () => s.scrollIntoView());
    nav.appendChild(b);
    return b;
  });

  const current = () => {
    const mid = window.innerHeight / 2;
    const i = sections.findIndex((s) => s.getBoundingClientRect().bottom > mid);
    return i === -1 ? sections.length - 1 : i;
  };
  const update = () => dots.forEach((d, i) => d.classList.toggle("active", i === current()));
  window.addEventListener("scroll", update, { passive: true });
  update();

  document.addEventListener("keydown", (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (!step || e.target.closest("details, input, textarea")) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(sections.length - 1, current() + step));
    sections[next].scrollIntoView();
  });
}

drawCharts();
drawSources();
watchReveals();
setUpNavigation();
