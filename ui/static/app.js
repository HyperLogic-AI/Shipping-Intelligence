let keyFactorsChart = null;
let delayBandsChart = null;
let orderCompareChart = null;
let currentDisplayedHours = 102.9;

const state = {
  routeMode: "cities",
  origin: "Tehran",
  dest: "Dubai",
  distanceKm: 1210,
  transport: { val: "truck", speed: 65, label: "🚚 Road Truck" },
  lead: { val: 4.0, label: "4.0 Days (Standard)" },
  ops: { val: 4.0, label: "Normal Ops (~4h)" },
  cong: { val: 5.5, label: "Moderate Jam" },
  weather: { val: 0.40, label: "🌦️ Light Rain" }
};

const HUB_COORDS = {
  "Tehran":       [35.6892, 51.3890],
  "Bandar Abbas": [27.1832, 56.2666],
  "Dubai":        [25.2048, 55.2708],
  "Istanbul":     [41.0082, 28.9784],
  "Doha":         [25.2854, 51.5310],
  "Muscat":       [23.5880, 58.3829],
  "Shanghai":     [31.2304, 121.4737],
  "Singapore":    [1.3521, 103.8198],
  "Rotterdam":    [51.9244, 4.4777],
  "Hamburg":      [53.5511, 9.9937],
  "London":       [51.5072, -0.1276],
  "Los Angeles":  [34.0522, -118.2437]
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function setRouteMode(mode) {
  state.routeMode = mode;
  const citiesPanel = document.getElementById("citiesModePanel");
  const citiesBtn = document.getElementById("modeCitiesBtn");
  const distBtn = document.getElementById("modeDistanceBtn");
  const distLabel = document.getElementById("distanceModeLabel");

  if (mode === "cities") {
    if (citiesPanel) citiesPanel.style.display = "grid";
    if (citiesBtn) citiesBtn.classList.add("active");
    if (distBtn) distBtn.classList.remove("active");
    if (distLabel) distLabel.textContent = "Calculated Route Distance:";
    onRouteChange();
  } else {
    if (citiesPanel) citiesPanel.style.display = "none";
    if (citiesBtn) citiesBtn.classList.remove("active");
    if (distBtn) distBtn.classList.add("active");
    if (distLabel) distLabel.textContent = "Enter Distance (km):";
    updateRouteLabels();
    runPrediction();
  }
}

function updateRouteLabels() {
  const oEl = document.getElementById("routeOriginLabel");
  const dEl = document.getElementById("routeDestLabel");
  const distEl = document.getElementById("routeDistLabel");
  if (state.routeMode === "cities") {
    if (oEl) oEl.textContent = state.origin.toUpperCase();
    if (dEl) dEl.textContent = state.dest.toUpperCase();
  } else {
    if (oEl) oEl.textContent = "CUSTOM ORIGIN";
    if (dEl) dEl.textContent = "DISTANCE ROUTE";
  }
  if (distEl) distEl.textContent = `${state.distanceKm.toLocaleString()} km`;
}

function applyDistanceToLead(km) {
  const speed = (state.transport && state.transport.speed) ? state.transport.speed : 65;
  const estDays = Math.max(0.05, Math.min(60, Number((km / (speed * 16)).toFixed(2))));
  state.lead = { val: estDays, label: `${estDays.toFixed(2)} Days (${state.transport.label})` };
  document.getElementById("lead_numeric").value = estDays.toFixed(2);
  syncButtons("leadOptions", estDays);
}

function selectTransport(btnEl) {
  document.querySelectorAll("#transportOptions .opt-btn").forEach(el => el.classList.remove("active"));
  btnEl.classList.add("active");
  const val = btnEl.dataset.val;
  const speed = parseFloat(btnEl.dataset.speed) || 65;
  const label = btnEl.querySelector("strong").textContent.trim();
  state.transport = { val, speed, label };
  applyDistanceToLead(state.distanceKm);
  runPrediction();
}

function onRouteChange() {
  state.origin = document.getElementById("originSelect").value;
  state.dest = document.getElementById("destSelect").value;
  const c1 = HUB_COORDS[state.origin];
  const c2 = HUB_COORDS[state.dest];
  if (c1 && c2) {
    const km = haversineKm(c1[0], c1[1], c2[0], c2[1]);
    state.distanceKm = km;
    document.getElementById("distance_km").value = km;
    applyDistanceToLead(km);
  }
  updateRouteLabels();
  runPrediction();
}

function onDistanceInput() {
  const raw = parseFloat(document.getElementById("distance_km").value);
  if (isNaN(raw) || raw < 10) return;
  if (state.routeMode !== "distance") {
    state.routeMode = "distance";
    const citiesPanel = document.getElementById("citiesModePanel");
    const citiesBtn = document.getElementById("modeCitiesBtn");
    const distBtn = document.getElementById("modeDistanceBtn");
    const distLabel = document.getElementById("distanceModeLabel");
    if (citiesPanel) citiesPanel.style.display = "none";
    if (citiesBtn) citiesBtn.classList.remove("active");
    if (distBtn) distBtn.classList.add("active");
    if (distLabel) distLabel.textContent = "Enter Distance (km):";
  }
  state.distanceKm = Math.round(raw);
  applyDistanceToLead(state.distanceKm);
  updateRouteLabels();
  runPrediction();
}

const FALLBACK_INSIGHTS = {
  metrics: {
    total_delivery_mae_hrs: 0.0706,
    total_delivery_rmse_hrs: 0.0890,
    total_delivery_r2: 0.9832,
    eta_variation_train_mae_hrs: 0.0706,
    eta_variation_test_mae_hrs: 0.0706,
    train_samples: 40000,
    test_samples: 10000
  },
  feature_importance: [
    { feature: "congestion_score", importance_pct: 23.0 },
    { feature: "historical_demand", importance_pct: 16.21 },
    { feature: "port_congestion_level", importance_pct: 16.13 },
    { feature: "traffic_congestion_level", importance_pct: 10.57 },
    { feature: "fuel_consumption_rate", importance_pct: 10.28 },
    { feature: "iot_temperature", importance_pct: 8.0 }
  ],
  delay_analysis: [
    { band: "Low Traffic", avg_actual_hours: 135.7, avg_predicted_hours: 134.39 },
    { band: "Moderate Jam", avg_actual_hours: 135.81, avg_predicted_hours: 134.32 },
    { band: "High Traffic", avg_actual_hours: 134.92, avg_predicted_hours: 133.6 },
    { band: "Severe Gridlock", avg_actual_hours: 135.03, avg_predicted_hours: 133.87 }
  ],
  sample_comparison: [
    { order_id: "ORD-5001", actual_hours: 26.0, predicted_hours: 29.4 },
    { order_id: "ORD-5002", actual_hours: 183.5, predicted_hours: 182.8 },
    { order_id: "ORD-5003", actual_hours: 342.9, predicted_hours: 345.0 },
    { order_id: "ORD-5004", actual_hours: 86.4, predicted_hours: 80.8 },
    { order_id: "ORD-5005", actual_hours: 219.3, predicted_hours: 214.1 },
    { order_id: "ORD-5006", actual_hours: 42.8, predicted_hours: 40.6 }
  ]
};

async function initDashboard() {
  let data = FALLBACK_INSIGHTS;
  try {
    const resp = await fetch("/api/health");
    if (!resp.ok) throw new Error("offline");
    await resp.json();
    document.getElementById("apiStatus").textContent = "● Backend Connected (Estimate)";
    document.getElementById("apiStatus").className = "badge badge-live";
  } catch (_) {
    document.getElementById("apiStatus").textContent = "● Preview Mode";
    document.getElementById("apiStatus").className = "badge badge-offline";
  }

  const m = data.metrics;
  document.getElementById("kpiR2").textContent = `${m.total_delivery_r2}`;
  document.getElementById("kpiAcc").textContent = "Variance explained, not prediction accuracy";
  document.getElementById("kpiMae").textContent = `${m.total_delivery_mae_hrs.toFixed(4)} hrs`;
  document.getElementById("kpiRmse").textContent = `Test RMSE: ${m.total_delivery_rmse_hrs.toFixed(4)} hrs`;
  document.getElementById("kpiVarMae").textContent = `${(m.total_delivery_mae_hrs * 60).toFixed(2)} min`;
  document.getElementById("kpiVarTrain").textContent = "Mean absolute error, not a guarantee";
  document.getElementById("kpiTestCount").textContent = `${m.test_samples.toLocaleString()}`;
  document.getElementById("kpiSplitInfo").textContent = `${m.train_samples.toLocaleString()} Train / ${m.test_samples.toLocaleString()} Test`;

  if (typeof Chart !== "undefined") {
    renderKeyFactors(data.feature_importance);
    renderDelayBands(data.delay_analysis);
    renderOrderCompare(data.sample_comparison);
  }
  recolorCharts();
  document.querySelectorAll(".kpi-val").forEach(e => { e.dataset.final = e.textContent; });
  await runPrediction();
}

function animateHours(targetHours) {
  const el = document.getElementById("predHours");
  if (isTerm()) { currentDisplayedHours = targetHours; typeText(el, `${targetHours.toFixed(1)} hrs`, { speed: 32 }); return; }
  const start = currentDisplayedHours;
  const duration = 320;
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = start + (targetHours - start) * eased;
    el.textContent = `${val.toFixed(1)} hrs`;
    if (progress < 1) requestAnimationFrame(step);
    else currentDisplayedHours = targetHours;
  }
  requestAnimationFrame(step);
}

function syncButtons(containerId, val) {
  document.querySelectorAll(`#${containerId} .opt-btn`).forEach(btn => {
    const bVal = parseFloat(btn.dataset.val);
    btn.classList.toggle("active", Math.abs(bVal - val) < 0.01);
  });
}

function applyPreset(name, btnEl) {
  document.querySelectorAll(".preset-btn").forEach(b => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  const presets = {
    express:  { lead: 2.0, leadLabel: "2.0 Days (Express)",   ops: 2.0, opsLabel: "Fast Ops (~2h)",    cong: 1.5, congLabel: "Clear Route",       weather: 0.10, weatherLabel: "☀️ Clear Sky" },
    standard: { lead: 4.0, leadLabel: "4.0 Days (Standard)",  ops: 4.0, opsLabel: "Normal Ops (~4h)",  cong: 5.5, congLabel: "Moderate Jam",      weather: 0.40, weatherLabel: "🌦️ Light Rain" },
    stormy:   { lead: 4.0, leadLabel: "4.0 Days (Standard)",  ops: 8.5, opsLabel: "Heavy Ops (~8.5h)", cong: 5.5, congLabel: "Moderate Jam",      weather: 0.92, weatherLabel: "⛈️ Severe Storm" },
    gridlock: { lead: 8.0, leadLabel: "8.0 Days (Long-Haul)", ops: 8.5, opsLabel: "Heavy Ops (~8.5h)", cong: 9.0, congLabel: "Severe Bottleneck", weather: 0.70, weatherLabel: "🌧️ Heavy Rain" }
  };

  const p = presets[name];
  if (!p) return;

  state.lead = { val: p.lead, label: p.leadLabel };
  state.ops = { val: p.ops, label: p.opsLabel };
  state.cong = { val: p.cong, label: p.congLabel };
  state.weather = { val: p.weather, label: p.weatherLabel };

  document.getElementById("lead_numeric").value = p.lead.toFixed(1);
  syncButtons("leadOptions", p.lead);
  syncButtons("opsOptions", p.ops);
  syncButtons("congOptions", p.cong);
  syncButtons("weatherOptions", p.weather);
  runPrediction();
}

function onNumericLeadInput() {
  const raw = parseFloat(document.getElementById("lead_numeric").value);
  if (isNaN(raw) || raw <= 0) return;
  const clamped = Math.min(60, Math.max(0.05, raw));
  state.lead = { val: clamped, label: `${clamped.toFixed(2)} Days (Custom)` };
  syncButtons("leadOptions", clamped);
  runPrediction();
}

function selectOption(groupKey, btnEl) {
  const containerId = {
    lead: "leadOptions",
    ops: "opsOptions",
    cong: "congOptions",
    weather: "weatherOptions"
  }[groupKey];

  document.querySelectorAll(`#${containerId} .opt-btn`).forEach(el => el.classList.remove("active"));
  btnEl.classList.add("active");

  const parsedVal = parseFloat(btnEl.dataset.val);
  const shortTitle = btnEl.querySelector("strong").textContent.trim();

  if (groupKey === "lead") {
    document.getElementById("lead_numeric").value = parsedVal.toFixed(1);
    state.lead = { val: parsedVal, label: `${parsedVal.toFixed(1)} Days (${shortTitle})` };
  } else {
    state[groupKey] = { val: parsedVal, label: shortTitle };
  }
  runPrediction();
}

function buildPayload() {
  const halfOps = Number((state.ops.val / 2.0).toFixed(2));
  
  // Map transport mode
  const transportMap = {
    'truck': 'truck',
    'air': 'air',
    'sea': 'sea',
    'rail': 'rail'
  };
  const transport = transportMap[state.transport.val] || 'truck';
  
  // Map weather severity (0-1 scale) to weather condition name
  const weatherSeverity = state.weather.val;
  let weatherCondition = 'clear';
  if (weatherSeverity >= 0.75) weatherCondition = 'stormy';
  else if (weatherSeverity >= 0.35) weatherCondition = 'rainy';
  else if (weatherSeverity >= 0.15) weatherCondition = 'cloudy';
  
  // Get current month
  const currentMonth = new Date().getMonth() + 1;
  
  return {
    distance_km: state.distanceKm,
    transport: transport,
    congestion_score: state.cong.val,
    weather_condition: weatherCondition,
    shipment_month: currentMonth,
    operations_hours: state.ops.val,
    lead_days: state.lead.val,
    weather_severity: state.weather.val,
    package_weight: 10.0
  };
}

function standaloneEstimate(p) {
  // Fallback standalone model using received parameters
  // Extract values with safe defaults
  const distanceKm = p.distance_km || 1210;
  const opsHours = p.operations_hours || 4.0;
  const congScore = p.congestion_score || 5.5;
  const weatherSeverity = p.weather_condition_severity !== undefined ? p.weather_condition_severity : state.weather.val;
  const leadDays = state.lead.val || 4.0;
  
  // Base estimate: lead time + operations
  const baseHours = (leadDays * 24.0) + opsHours;
  
  // Weather delay (0-7 hours depending on severity)
  const weatherDelay = weatherSeverity * 7.0;
  
  // Congestion delay (0-10 hours depending on congestion level)
  const congDelay = Math.max(0, (congScore - 1.5) * 1.5);
  
  // Distance factor (small buffer added based on distance)
  const distanceFactor = Math.max(0, (distanceKm - 1000) / 2000);
  
  // Final prediction
  const predHrs = Number((baseHours + weatherDelay + congDelay + distanceFactor).toFixed(1));
  const predDays = Number((predHrs / 24.0).toFixed(2));
  
  // Determine delay tier
  const high = congScore >= 7.5 || weatherSeverity >= 0.75;
  const mid = !high && (congScore >= 4.0 || weatherSeverity >= 0.35);

  return {
    predicted_delivery_hours: predHrs,
    predicted_delivery_days: predDays,
    window_low_hours: Number(Math.max(1, predHrs - 2.4).toFixed(1)),
    window_high_hours: Number((predHrs + 2.4).toFixed(1)),
    delay_tier: high ? "ELEVATED DELAY EXPOSURE" : (mid ? "MODERATE DELAY WATCH" : "STANDARD SCHEDULE"),
    tier_level: high ? "high" : (mid ? "medium" : "low"),
    delay_analysis_note: high
      ? "Severe congestion or stormy weather aligns with longer transit times in historical orders."
      : (mid ? "Moderate traffic or rain/wind may add mild schedule variation." : "Clear route and calm/light weather match standard transit expectations.")
  };
}

async function runPrediction() {
  const payload = buildPayload();
  let out;
  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("api");
    const apiResponse = await res.json();
    
    // Convert API response to UI format
    if (apiResponse.status === 'success') {
      const predHrs = apiResponse.prediction_eta_hours;
      const predDays = apiResponse.prediction_eta_days;
      const ci = apiResponse.confidence_interval;
      
      // Determine delay tier based on prediction
      const high = predHrs > 120;
      const mid = predHrs > 72 && predHrs <= 120;
      
      out = {
        predicted_delivery_hours: predHrs,
        predicted_delivery_days: predDays,
        window_low_hours: ci.lower_hours,
        window_high_hours: ci.upper_hours,
        delay_tier: high ? "ELEVATED DELAY EXPOSURE" : (mid ? "MODERATE DELAY WATCH" : "STANDARD SCHEDULE"),
        tier_level: high ? "high" : (mid ? "medium" : "low"),
        delay_analysis_note: high
          ? "Estimated extended transit time based on route conditions."
          : (mid ? "Moderate transit time estimated with current route parameters." : "Standard delivery window estimated from route conditions.")
      };
    } else {
      throw new Error("api");
    }
  } catch (_) {
    document.getElementById("apiStatus").textContent = "● Preview Mode";
    document.getElementById("apiStatus").className = "badge badge-offline";
    out = standaloneEstimate(payload);
  }

  animateHours(Number(out.predicted_delivery_hours));
  typeText(document.getElementById("predDays"), `${out.predicted_delivery_days} days • Window: ${out.window_low_hours}–${out.window_high_hours} hrs`, { speed: 10 });
  typeText(document.getElementById("delayNoteBox"), out.delay_analysis_note, { speed: 10 });

  const badge = document.getElementById("tierBadge");
  badge.textContent = out.delay_tier;
  badge.className = `tier-badge tier-${out.tier_level}`;
  if (window.sfx) sfx.result(out.tier_level);

  const riskPct = Math.min(96, Math.round(state.cong.val * 6.5 + state.weather.val * 32));
  const arc = document.getElementById("riskArc");
  document.getElementById("riskNumber").textContent = `${riskPct}%`;
  arc.style.strokeDashoffset = (251.3 * (1 - riskPct / 100)).toFixed(1);
  arc.style.stroke = out.tier_level === "high" ? "#ef4444" : (out.tier_level === "medium" ? "#f59e0b" : "#10b981");

  const pulseDur = Math.max(1.8, (state.cong.val * 0.7)).toFixed(1) + "s";
  document.getElementById("routePulse").setAttribute("dur", pulseDur);

  document.getElementById("factorsList").innerHTML = [
    `<li><span>Route &amp; Distance</span><strong>${state.origin} → ${state.dest} (${state.distanceKm.toLocaleString()} km)</strong></li>`,
    `<li><span>Transport Mode</span><strong>${state.transport.label}</strong></li>`,
    `<li><span>Lead Time</span><strong>${state.lead.label}</strong></li>`,
    `<li><span>Handling &amp; Customs</span><strong>${state.ops.label}</strong></li>`,
    `<li><span>Traffic &amp; Port</span><strong>${state.cong.label}</strong></li>`,
    `<li><span>Weather</span><strong>${state.weather.label}</strong></li>`
  ].join("");
}

function formatFeatureName(name) {
  return name.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function renderKeyFactors(items) {
  const ctx = document.getElementById("keyFactorsChart");
  if (keyFactorsChart) keyFactorsChart.destroy();
  keyFactorsChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: items.map(i => formatFeatureName(i.feature)),
      datasets: [{
        label: "Relative Weight (%)",
        data: items.map(i => i.importance_pct),
        backgroundColor: window.accentPalette(6),
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false, external: glassTooltip } },
      scales: {
        x: { grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: "#94a3b8" } },
        y: { grid: { display: false }, ticks: { color: "#f8fafc", font: { size: 11 } } }
      }
    }
  });
}

function renderDelayBands(bands) {
  const ctx = document.getElementById("delayBandsChart");
  if (delayBandsChart) delayBandsChart.destroy();
  delayBandsChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: bands.map(b => b.band),
      datasets: [
        { label: "Actual (hrs)", data: bands.map(b => b.avg_actual_hours), backgroundColor: window.accentPalette(4)[0], borderRadius: 5 },
        { label: "Predicted (hrs)", data: bands.map(b => b.avg_predicted_hours), backgroundColor: window.accentPalette(4)[3], borderRadius: 5 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: "#f8fafc" } }, tooltip: { enabled: false, external: glassTooltip } },
      scales: {
        x: { grid: { display: false }, ticks: { color: "#f8fafc", font: { size: 10 } } },
        y: { grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: "#94a3b8" } }
      }
    }
  });
}

function renderOrderCompare(samples) {
  const ctx = document.getElementById("orderCompareChart");
  if (orderCompareChart) orderCompareChart.destroy();
  orderCompareChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: samples.map(s => s.order_id),
      datasets: [
        { label: "Actual (hrs)", data: samples.map(s => s.actual_hours), borderColor: window.accentPalette(4)[3], backgroundColor: window.accentPalette(4)[3].replace(")", " / 0.16)"), tension: 0.35, fill: true },
        { label: "Predicted (hrs)", data: samples.map(s => s.predicted_hours), borderColor: window.accentPalette(4)[0], borderDash: [5, 5], tension: 0.35 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: "#f8fafc" } }, tooltip: { enabled: false, external: glassTooltip } },
      scales: {
        x: { grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: "#94a3b8" } },
        y: { grid: { color: "rgba(255,255,255,0.06)" }, ticks: { color: "#94a3b8" } }
      }
    }
  });
}



/* ---------- Terminal theme: typing animations ---------- */
const isTerm = () => document.documentElement.classList.contains("theme-terminal");
const typedEls = new Set();
function typeText(el, text, o = {}) {
  const { speed = 16, delay = 0, force = false } = o;
  clearInterval(el._ty); clearTimeout(el._td); el.classList.remove("typing");
  if (!isTerm()) { el.textContent = text; el._full = text; return; }
  if (!force && el._full === text && el.textContent === text) return;
  el._full = text; typedEls.add(el); el.textContent = "";
  el._td = setTimeout(() => {
    let i = 0; el.classList.add("typing");
    el._ty = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) { clearInterval(el._ty); el.classList.remove("typing"); } }, speed);
  }, delay);
}
function restoreTyped() {
  typedEls.forEach(el => { clearInterval(el._ty); clearTimeout(el._td); el.classList.remove("typing"); if (el._full != null) el.textContent = el._full; });
  typedEls.clear();
}
function typePanel(panel) {
  if (!panel) return;
  [...panel.querySelectorAll(".kpi-label,.kpi-note,h2,.selector-title,.output-tag,.preset-label,.factors-title")].filter(e => !e.children.length)
    .forEach((el, i) => typeText(el, el.classList.contains("typing") ? el._full : el.textContent, { speed: 14, delay: i * 55, force: true }));
}
function applyThemeUI(first) {
  splitHero();
  const h1 = document.getElementById("heroTitle"), sub = document.querySelector(".hero .subtitle");
  if (sub._base == null) sub._base = sub.textContent;
  h1.classList.remove("typed"); clearTimeout(window._ht);
  if (isTerm()) {
    const n = h1.querySelectorAll(".ch").length;
    window._ht = setTimeout(() => h1.classList.add("typed"), n * 75 + 450);
    typeText(sub, sub._base, { speed: 24, delay: n * 75 + 700, force: true });
    typePanel(document.querySelector(".panel:not([hidden])"));
  } else if (!first) {
    restoreTyped(); sub.textContent = sub._base;
    sub.style.animation = "none"; void sub.offsetWidth; sub.style.animation = "";
  }
}
window.addEventListener("themechange", () => { applyThemeUI(); recolorCharts(); });

/* ---------- UI: hero title, tabs, counters, reveals, glass highlight ---------- */
function splitHero() {
  const h = document.getElementById("heroTitle");
  let i = 0;
  h.innerHTML = (h.getAttribute("aria-label") || h.textContent).split(" ").map(w =>
    `<span class="wd">${w.split("").map(c => `<span class="ch" style="--i:${i++}">${c}</span>`).join("")}</span>`).join("");
}

function tweenKpis() {
  if (isTerm()) { document.querySelectorAll(".kpi-val").forEach((el, i) => typeText(el, el.dataset.final || el.textContent, { speed: 70, delay: i * 140, force: true })); return; }
  document.querySelectorAll(".kpi-val").forEach(el => {
    const f = el.dataset.final || el.textContent;
    const m = f.match(/\d[\d,]*\.?\d*/);
    if (!m) return;
    const num = parseFloat(m[0].replace(/,/g, "")), dec = (m[0].split(".")[1] || "").length, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 1100), v = num * (1 - Math.pow(1 - k, 4));
      el.textContent = k < 1 ? f.replace(m[0], v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })) : f;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

const revealIO = "IntersectionObserver" in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } }), { threshold: 0.12 })
  : null;
function watchReveals(root) {
  root.querySelectorAll(".reveal:not(.in)").forEach(el => revealIO ? revealIO.observe(el) : el.classList.add("in"));
}

function movePill() {
  const b = document.querySelector(".tab.active"), pill = document.querySelector(".pill");
  pill.style.width = b.offsetWidth + "px";
  pill.style.transform = `translateX(${b.offsetLeft}px)`;
}

function setTab(name) {
  document.querySelectorAll(".tab").forEach(t => {
    const on = t.dataset.tab === name;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", on);
  });
  document.querySelectorAll(".panel").forEach(p => { p.hidden = p.id !== `panel-${name}`; });
  movePill();
  const panel = document.getElementById(`panel-${name}`);
  watchReveals(panel);
  if (isTerm()) typePanel(panel);
  const nav = document.querySelector(".tabs");
  if (scrollY > nav.offsetTop) window.scrollTo({ top: nav.offsetTop - 14, behavior: "smooth" });
  if (name === "perf") {
    tweenKpis();
    [keyFactorsChart, delayBandsChart, orderCompareChart].forEach(c => { if (c) { c.resize(); c.reset(); c.update(); } });
  }
}

document.addEventListener("pointermove", e => {
  const g = e.target.closest && e.target.closest(".glass, .opt-btn");
  if (!g) return;
  const r = g.getBoundingClientRect();
  g.style.setProperty("--mx", (e.clientX - r.left) + "px");
  g.style.setProperty("--my", (e.clientY - r.top) + "px");
});

function glassTooltip({ chart, tooltip }) {
  let el = document.getElementById("glassTip");
  if (!el) { el = document.createElement("div"); el.id = "glassTip"; el.className = "glass-tip"; document.body.appendChild(el); }
  if (tooltip.opacity === 0) { el.classList.remove("on"); return; }
  const line = chart.config.type === "line";
  el.innerHTML = `<b>${(tooltip.title || []).join(" ")}</b>` + tooltip.dataPoints.map((dp, i) => {
    const c = tooltip.labelColors[i], col = line ? c.borderColor : c.backgroundColor;
    return `<div><i style="background:${col}"></i>${dp.dataset.label}: <strong>${dp.formattedValue}</strong></div>`;
  }).join("");
  const r = chart.canvas.getBoundingClientRect();
  el.style.left = (r.left + tooltip.caretX) + "px";
  el.style.top = (r.top + tooltip.caretY) + "px";
  el.classList.add("on");
}

function enhanceSelects() {
  const menus = [];
  const closeAll = () => menus.forEach(m => m.close());
  document.querySelectorAll("select.route-select").forEach(sel => {
    const wrap = document.createElement("div"); wrap.className = "dd";
    sel.parentNode.insertBefore(wrap, sel); wrap.appendChild(sel);
    sel.classList.add("dd-native"); sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "dd-btn"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
    wrap.appendChild(btn);
    // the menu lives on <body> so it can refract the sky behind it like every other liquid-glass panel
    const menu = document.createElement("div"); menu.className = "dd-menu glass"; menu.setAttribute("role", "listbox");
    const list = document.createElement("ul"); list.className = "dd-list"; menu.appendChild(list);
    document.body.appendChild(menu); if (window.liquidGlass) window.liquidGlass(menu);
    const sync = () => { btn.textContent = sel.options[sel.selectedIndex].text; [...list.children].forEach((li, i) => li.setAttribute("aria-selected", i === sel.selectedIndex)); };
    const change = n => { sel.selectedIndex = n; sel.dispatchEvent(new Event("change", { bubbles: true })); sync(); };
    const close = () => { menu.classList.remove("open"); wrap.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); };
    menus.push({ close });
    [...sel.options].forEach((o, i) => {
      const li = document.createElement("li"); li.className = "dd-item"; li.setAttribute("role", "option"); li.textContent = o.text;
      li.addEventListener("click", () => { change(i); close(); btn.focus(); });
      list.appendChild(li);
    });
    btn.addEventListener("click", e => {
      e.stopPropagation();
      if (menu.classList.contains("open")) return close();
      closeAll();
      const r = btn.getBoundingClientRect();
      menu.style.width = r.width + "px"; menu.style.left = r.left + "px"; menu.style.top = (r.bottom + 8) + "px";
      const h = menu.offsetHeight, up = r.bottom + 8 + h > innerHeight - 10 && r.top - 8 - h > 10;
      menu.classList.toggle("up", up); if (up) menu.style.top = (r.top - 8 - h) + "px";
      menu.classList.add("open"); wrap.classList.add("open"); btn.setAttribute("aria-expanded", "true");
      const s = list.children[sel.selectedIndex]; if (s) list.scrollTop = s.offsetTop - 80;
    });
    btn.addEventListener("keydown", e => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); change(Math.max(0, Math.min(sel.options.length - 1, sel.selectedIndex + (e.key === "ArrowDown" ? 1 : -1)))); }
    });
    document.addEventListener("click", e => { if (!wrap.contains(e.target) && !menu.contains(e.target)) close(); });
    addEventListener("scroll", close, { passive: true }); addEventListener("resize", close);
    sync();
  });
}

function recolorCharts() {
  const cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue("--acc").trim(), accL = cs.getPropertyValue("--acc-l").trim();
  const term = isTerm(), fg = term ? `rgb(${accL})` : "#f8fafc", mu = term ? `rgba(${acc},.8)` : "#94a3b8", gr = term ? `rgba(${acc},.2)` : "rgba(255,255,255,0.06)";
  const fam = term ? "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace" : "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  const p4 = accentPalette(4), p6 = accentPalette(6);
  const look = (c, xT, yT, xG, yG) => {
    const o = c.options; o.font = { family: fam };
    o.scales.x.ticks.color = xT; o.scales.y.ticks.color = yT; o.scales.x.grid.color = xG; o.scales.y.grid.color = yG;
    if (o.plugins.legend.labels) o.plugins.legend.labels.color = fg;
  };
  if (keyFactorsChart) { keyFactorsChart.data.datasets[0].backgroundColor = p6; look(keyFactorsChart, mu, fg, gr, gr); keyFactorsChart.update("none"); }
  if (delayBandsChart) { const d = delayBandsChart.data.datasets; d[0].backgroundColor = p4[0]; d[1].backgroundColor = p4[3]; look(delayBandsChart, fg, mu, gr, gr); delayBandsChart.update("none"); }
  if (orderCompareChart) { const d = orderCompareChart.data.datasets; d[0].borderColor = p4[3]; d[0].backgroundColor = p4[3].replace(")", " / 0.16)"); d[1].borderColor = p4[0]; look(orderCompareChart, mu, mu, gr, gr); orderCompareChart.update("none"); }
}
window.addEventListener("accentchange", recolorCharts);

window.addEventListener("DOMContentLoaded", () => {
  applyThemeUI(true);
  enhanceSelects();
  document.querySelectorAll(".option-grid, .preset-buttons").forEach(g => [...g.children].forEach((b, i) => b.style.setProperty("--k", i)));
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => setTab(t.dataset.tab)));
  window.addEventListener("resize", movePill);
  movePill();
  watchReveals(document.getElementById("panel-predict"));
  initDashboard();
});
window.addEventListener("load", movePill);
