// The world map. Colors each country by the chosen layer (access score or one of
// its three parts), shows a tooltip on hover and the country's data, with sources,
// in the side panel on click. Also fills the legend and the table view.
// All values come from js/data.js, which the pipeline generates.

const WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";
const NO_DATA_FILL = "url(#nodata)";

const SCREENING_TEXT = { yes: "Yes, nationwide", partial: "Pilot or regional only", no: "No" };
const DRUG_NAMES = { nusinersen: "Nusinersen", risdiplam: "Risdiplam", onasemnogene: "Zolgensma (gene therapy)" };

// Each layer: how to read a country's value and which color each value gets.
// Sequential blue throughout: lighter = less access.
const LAYERS = {
  screening: {
    label: "Newborn screening",
    value: (c) => c.screening,
    steps: [
      { label: "None", color: "#b6d5f8", test: (v) => v === "no" },
      { label: "Pilot or regional", color: "#519ced", test: (v) => v === "partial" },
      { label: "Nationwide", color: "#0e3d7e", test: (v) => v === "yes" },
    ],
    format: (v) => SCREENING_TEXT[v],
  },
  treatments: {
    label: "SMA drugs approved",
    value: (c) => c.treatments,
    steps: [0, 1, 2, 3].map((n, i) => ({
      label: `${n} of 3`, color: ["#b6d5f8", "#6aabf1", "#2370cd", "#0e3d7e"][i], test: (v) => v === n,
    })),
    format: (v) => `${v} of 3 approved`,
  },
  plan: {
    label: "National plan",
    value: (c) => c.plan,
    steps: [
      { label: "No plan", color: "#b6d5f8", test: (v) => v === false },
      { label: "Has a plan", color: "#0e3d7e", test: (v) => v === true },
    ],
    format: (v) => (v ? "Has a national plan" : "No national plan"),
  },
  score: {
    label: "Access score",
    value: (c) => c.score,
    steps: [
      { label: "0–24", color: "#b6d5f8", test: (v) => v < 25 },
      { label: "25–49", color: "#6aabf1", test: (v) => v < 50 },
      { label: "50–74", color: "#2370cd", test: (v) => v < 75 },
      { label: "75–100", color: "#0e3d7e", test: () => true },
    ],
    format: (v) => `${v} / 100`,
  },
};

// Screening opens first: it is the variable with data across every income group.
let activeLayer = "screening";

function valueOf(country, layer) {
  const v = country ? LAYERS[layer].value(country) : null;
  return v === undefined ? null : v;
}

function fillFor(country, layer) {
  const v = valueOf(country, layer);
  return v == null ? NO_DATA_FILL : LAYERS[layer].steps.find((s) => s.test(v)).color;
}

const noData = '<span class="nodata-text">No data</span>';

function sourceLink(src, label) {
  return src ? `<a href="${src.url}" target="_blank" rel="noopener" title="${(src.text || "").replace(/"/g, "&quot;")}">${label}</a>` : "";
}

function drugList(c) {
  if (["nusinersen", "risdiplam", "onasemnogene"].every((d) => c[d] == null)) return noData;
  const mark = { yes: "✓", no: "✗" };
  return Object.entries(DRUG_NAMES)
    .map(([key, name]) => `<li class="drug-${c[key] ?? "unknown"}"><span>${mark[c[key]] ?? "?"}</span>${name}</li>`)
    .join("");
}

function panelHtml(name, c) {
  if (!c) return `<h3>${name}</h3><p class="score nodata-text">No data</p>`;
  const links = [sourceLink(c.sources.treatments, "drugs"), sourceLink(c.sources.screening, "screening"), sourceLink(c.sources.plan, "plan")]
    .filter(Boolean).join(" · ");
  return `
    <h3>${c.name}</h3>
    <p class="income">${c.income ? c.income + " income" : "Income group not classified"}</p>
    <p class="score">${c.score == null ? noData : `${c.score}<small> / 100 access score</small>`}</p>
    <dl>
      <dt>SMA drugs approved</dt>
      <dd><ul class="drugs">${drugList(c)}</ul></dd>
      <dt>Newborn screening for SMA</dt>
      <dd>${c.screening == null ? noData : SCREENING_TEXT[c.screening]}</dd>
      <dt>National rare disease plan</dt>
      <dd>${c.plan == null ? noData : c.plan ? (c.plan_name || "Yes") : "No"}</dd>
      <dt>Gene therapy price</dt>
      <dd>${c.years_of_income == null ? noData : `≈ ${Math.round(c.years_of_income).toLocaleString()} years of average income`}</dd>
    </dl>
    ${links ? `<p class="panel-sources">Sources: ${links}</p>` : ""}`;
}

function drawLegend() {
  const layer = LAYERS[activeLayer];
  const items = layer.steps.map((s) => `<span><i style="background:${s.color}"></i>${s.label}</span>`);
  items.push('<span><i class="nodata-swatch"></i>No data</span>');
  const n = Object.values(COUNTRIES).filter((c) => valueOf(c, activeLayer) != null).length;
  document.getElementById("legend").innerHTML =
    `<strong>${layer.label}</strong>${items.join("")}<span class="coverage">${n} countries with data</span>`;
}

function drawTable() {
  const fmt = (v) => (v == null ? "–" : v === true ? "yes" : v === false ? "no" : v);
  const rows = Object.values(COUNTRIES)
    .filter((c) => c.treatments != null || c.screening != null || c.plan != null)
    .sort((x, y) => (y.score ?? -1) - (x.score ?? -1) || x.name.localeCompare(y.name));
  document.getElementById("score-table").innerHTML =
    "<thead><tr><th>Country</th><th>Income</th><th>Score</th><th>Drugs</th><th>Screening</th><th>Plan</th></tr></thead><tbody>" +
    rows.map((c) => `<tr><td>${c.name}</td><td>${fmt(c.income)}</td><td>${fmt(c.score)}</td><td>${fmt(c.treatments)}</td><td>${fmt(c.screening)}</td><td>${fmt(c.plan)}</td></tr>`).join("") +
    "</tbody>";
}

function drawLayerButtons(onChange) {
  const box = document.getElementById("layers");
  box.innerHTML = Object.entries(LAYERS)
    .map(([key, l]) => `<button type="button" data-layer="${key}" aria-pressed="${key === activeLayer}">${l.label}</button>`)
    .join("");
  box.addEventListener("click", (e) => {
    const key = e.target.dataset.layer;
    if (!key) return;
    activeLayer = key;
    box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.layer === key));
    drawLegend();
    onChange();
  });
}

async function drawMap() {
  const svg = d3.select("#world");
  const width = 960, height = 470;
  svg.attr("viewBox", `0 0 ${width} ${height}`);

  // Hatched fill for "no data", so it never reads as a low value.
  svg.append("defs").append("pattern")
    .attr("id", "nodata").attr("width", 5).attr("height", 5)
    .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)")
    .call((p) => {
      p.append("rect").attr("width", 5).attr("height", 5).attr("fill", "#e6e3de");
      p.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 5).attr("stroke", "#cfcac2").attr("stroke-width", 1.5);
    });

  let world;
  try {
    world = await d3.json(WORLD_URL);
  } catch (err) {
    svg.append("text").attr("x", width / 2).attr("y", height / 2).attr("text-anchor", "middle")
      .text("The map needs an internet connection to load.");
    return;
  }

  const features = topojson.feature(world, world.objects.countries).features
    .filter((f) => f.properties.name !== "Antarctica");
  const projection = d3.geoNaturalEarth1().fitSize([width, height], { type: "FeatureCollection", features });
  const path = d3.geoPath(projection);

  const tooltip = document.getElementById("tooltip");
  const box = document.querySelector(".map-box");
  const panel = document.getElementById("panel");

  const shapes = svg.append("g").selectAll("path")
    .data(features)
    .join("path")
    .attr("d", path)
    .attr("fill", (f) => fillFor(COUNTRIES[f.id], activeLayer))
    .on("mousemove", (event, f) => {
      const c = COUNTRIES[f.id];
      const v = valueOf(c, activeLayer);
      const [x, y] = d3.pointer(event, box);
      tooltip.hidden = false;
      tooltip.style.left = x + "px";
      tooltip.style.top = y + "px";
      tooltip.textContent = `${c?.name ?? f.properties.name}: ${v == null ? "No data" : LAYERS[activeLayer].format(v)}`;
    })
    .on("mouseleave", () => { tooltip.hidden = true; })
    .on("click", function (event, f) {
      svg.selectAll("path.selected").classed("selected", false);
      d3.select(this).classed("selected", true).raise();
      panel.innerHTML = panelHtml(f.properties.name, COUNTRIES[f.id]);
    });

  drawLayerButtons(() => shapes.attr("fill", (f) => fillFor(COUNTRIES[f.id], activeLayer)));
}

drawLegend();
drawTable();
drawMap();
