(function () {
  const neighborhoodProfiles = [
    { name: "Downtown Core", premium: 130000, transit: 1.2, school: 8.1, crime: 4.8, income: 118000 },
    { name: "Riverside", premium: 98000, transit: 2.5, school: 8.8, crime: 2.6, income: 126000 },
    { name: "Greenfield", premium: 62000, transit: 5.8, school: 7.9, crime: 3.4, income: 96000 },
    { name: "Hillcrest", premium: 82000, transit: 4.2, school: 9.2, crime: 2.1, income: 134000 },
    { name: "Sunset Park", premium: 41000, transit: 6.4, school: 7.2, crime: 3.8, income: 88000 },
    { name: "Lakeside", premium: 119000, transit: 3.1, school: 8.9, crime: 2.4, income: 142000 },
    { name: "Oakridge", premium: 55000, transit: 6.9, school: 7.5, crime: 3.1, income: 91000 },
    { name: "Maple Heights", premium: 27000, transit: 8.4, school: 6.8, crime: 4.2, income: 76000 }
  ];

  const propertyTypes = [
    { name: "Apartment", factor: -32000 },
    { name: "Townhouse", factor: 12000 },
    { name: "Villa", factor: 86000 },
    { name: "Detached", factor: 46000 }
  ];

  const featureNames = [
    "area",
    "bedrooms",
    "bathrooms",
    "age",
    "distanceToMetro",
    "schoolRating",
    "crimeIndex",
    "lotSize",
    "garageSpaces",
    "localIncome",
    "energyScore",
    "neighborhoodPremium",
    "propertyTypeFactor"
  ];

  function mulberry32(seed) {
    return function () {
      let t = (seed += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomBetween(rand, min, max) {
    return min + (max - min) * rand();
  }

  function randomNormal(rand, mean, stdDev) {
    const u1 = Math.max(rand(), 1e-9);
    const u2 = Math.max(rand(), 1e-9);
    const mag = Math.sqrt(-2 * Math.log(u1));
    const z0 = mag * Math.cos(2 * Math.PI * u2);
    return mean + z0 * stdDev;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function generateDataset(size) {
    const rand = mulberry32(20260312);
    const dataset = [];

    for (let i = 0; i < size; i += 1) {
      const neighborhood = neighborhoodProfiles[i % neighborhoodProfiles.length];
      const propertyType = propertyTypes[Math.floor(rand() * propertyTypes.length)];
      const area = Math.round(randomBetween(rand, 650, 4300));
      const bedrooms = clamp(Math.round(area / 520 + randomNormal(rand, 0, 0.8)), 1, 7);
      const bathrooms = clamp(Math.round((bedrooms - 0.3 + rand()) * 2) / 2, 1, 6);
      const age = Math.round(randomBetween(rand, 0, 45));
      const distanceToMetro = Math.max(0.4, Number((neighborhood.transit + randomNormal(rand, 0, 1.4)).toFixed(1)));
      const schoolRating = clamp(Number((neighborhood.school + randomNormal(rand, 0, 0.6)).toFixed(1)), 4.5, 9.9);
      const crimeIndex = clamp(Number((neighborhood.crime + randomNormal(rand, 0, 0.7)).toFixed(1)), 1.1, 8.8);
      const lotSize = Math.round(area * randomBetween(rand, 1.2, 3.4));
      const garageSpaces = clamp(Math.round(randomBetween(rand, 0, 3.4)), 0, 4);
      const localIncome = Math.round(neighborhood.income + randomNormal(rand, 0, 12000));
      const energyScore = clamp(Number((randomBetween(rand, 4.5, 9.6) - age * 0.03 + rand() * 0.6).toFixed(1)), 2.5, 9.8);
      const noise = randomNormal(rand, 0, 28000);
      const viewPremium = neighborhood.name === "Lakeside" ? 24000 : 0;
      const densityAdjustment = propertyType.name === "Apartment" ? -18000 : propertyType.name === "Villa" ? 52000 : 0;

      const price =
        50000 +
        area * 150 +
        bedrooms * 19000 +
        bathrooms * 24000 +
        lotSize * 18 +
        garageSpaces * 11000 +
        localIncome * 1.45 +
        schoolRating * 18500 +
        energyScore * 9000 +
        neighborhood.premium +
        viewPremium +
        densityAdjustment -
        age * 1250 -
        distanceToMetro * 5400 -
        crimeIndex * 15000 +
        noise;

      dataset.push({
        id: `H-${String(i + 1).padStart(4, "0")}`,
        neighborhood: neighborhood.name,
        propertyType: propertyType.name,
        area,
        bedrooms,
        bathrooms,
        age,
        distanceToMetro,
        schoolRating,
        crimeIndex,
        lotSize,
        garageSpaces,
        localIncome,
        energyScore,
        neighborhoodPremium: neighborhood.premium,
        propertyTypeFactor: propertyType.factor,
        price: Math.round(clamp(price, 95000, 1450000))
      });
    }

    return dataset;
  }

  function splitDataset(dataset, testRatio) {
    const testSize = Math.floor(dataset.length * testRatio);
    return {
      train: dataset.slice(0, dataset.length - testSize),
      test: dataset.slice(dataset.length - testSize)
    };
  }

  function computeScaler(rows) {
    const means = {};
    const stds = {};
    featureNames.forEach((feature) => {
      const values = rows.map((row) => row[feature]);
      const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
      const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
      means[feature] = mean;
      stds[feature] = Math.sqrt(variance) || 1;
    });
    return { means, stds };
  }

  function standardizeRow(row, scaler) {
    return featureNames.map((feature) => (row[feature] - scaler.means[feature]) / scaler.stds[feature]);
  }

  function transpose(matrix) {
    return matrix[0].map((_, columnIndex) => matrix.map((row) => row[columnIndex]));
  }

  function multiplyMatrices(a, b) {
    const rows = a.length;
    const cols = b[0].length;
    const shared = b.length;
    const result = Array.from({ length: rows }, () => Array(cols).fill(0));
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        let total = 0;
        for (let k = 0; k < shared; k += 1) {
          total += a[i][k] * b[k][j];
        }
        result[i][j] = total;
      }
    }
    return result;
  }

  function inverseMatrix(matrix) {
    const n = matrix.length;
    const augmented = matrix.map((row, i) => [
      ...row.map((value) => Number(value)),
      ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    ]);

    for (let i = 0; i < n; i += 1) {
      let pivot = augmented[i][i];
      if (Math.abs(pivot) < 1e-10) {
        let swapRow = i + 1;
        while (swapRow < n && Math.abs(augmented[swapRow][i]) < 1e-10) {
          swapRow += 1;
        }
        if (swapRow === n) {
          throw new Error("Matrix is singular and cannot be inverted.");
        }
        [augmented[i], augmented[swapRow]] = [augmented[swapRow], augmented[i]];
        pivot = augmented[i][i];
      }

      for (let j = 0; j < 2 * n; j += 1) {
        augmented[i][j] /= pivot;
      }

      for (let r = 0; r < n; r += 1) {
        if (r === i) {
          continue;
        }
        const factor = augmented[r][i];
        for (let c = 0; c < 2 * n; c += 1) {
          augmented[r][c] -= factor * augmented[i][c];
        }
      }
    }

    return augmented.map((row) => row.slice(n));
  }

  function trainRidgeRegression(trainRows, lambda) {
    const scaler = computeScaler(trainRows);
    const X = trainRows.map((row) => [1, ...standardizeRow(row, scaler)]);
    const y = trainRows.map((row) => [row.price]);
    const Xt = transpose(X);
    const XtX = multiplyMatrices(Xt, X);

    for (let i = 1; i < XtX.length; i += 1) {
      XtX[i][i] += lambda;
    }

    const XtY = multiplyMatrices(Xt, y);
    const inverse = inverseMatrix(XtX);
    const coefficients = multiplyMatrices(inverse, XtY).map((entry) => entry[0]);

    return {
      scaler,
      intercept: coefficients[0],
      coefficients: coefficients.slice(1)
    };
  }

  function predictPrice(model, row) {
    const standardized = standardizeRow(row, model.scaler);
    return model.intercept + standardized.reduce((sum, value, index) => sum + value * model.coefficients[index], 0);
  }

  function evaluateModel(model, rows) {
    const scored = rows.map((row) => {
      const predicted = predictPrice(model, row);
      return { ...row, predicted, residual: row.price - predicted };
    });

    const actualMean = scored.reduce((sum, row) => sum + row.price, 0) / scored.length;
    const ssRes = scored.reduce((sum, row) => sum + (row.price - row.predicted) ** 2, 0);
    const ssTot = scored.reduce((sum, row) => sum + (row.price - actualMean) ** 2, 0);
    const mae = scored.reduce((sum, row) => sum + Math.abs(row.residual), 0) / scored.length;
    const rmse = Math.sqrt(ssRes / scored.length);
    const r2 = 1 - ssRes / ssTot;

    return { scored, mae, rmse, r2 };
  }

  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(value);
  }

  function formatCompactCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 1
    }).format(value);
  }

  function getNeighborhoodProfile(name) {
    return neighborhoodProfiles.find((item) => item.name === name);
  }

  function getPropertyType(name) {
    return propertyTypes.find((item) => item.name === name);
  }

  function featureImportances(model) {
    return featureNames
      .map((feature, index) => ({ feature, impact: Math.abs(model.coefficients[index]) }))
      .sort((a, b) => b.impact - a.impact);
  }

  function neighborhoodSummary(rows) {
    return neighborhoodProfiles
      .map((profile) => {
        const matches = rows.filter((row) => row.neighborhood === profile.name);
        const avg = matches.reduce((sum, row) => sum + row.price, 0) / matches.length;
        return { name: profile.name, averagePrice: avg };
      })
      .sort((a, b) => b.averagePrice - a.averagePrice);
  }

  function getComparables(target, rows, count) {
    return [...rows]
      .map((row) => {
        const distance =
          Math.abs(row.area - target.area) / 600 +
          Math.abs(row.bedrooms - target.bedrooms) * 1.4 +
          Math.abs(row.bathrooms - target.bathrooms) * 1.1 +
          Math.abs(row.schoolRating - target.schoolRating) * 1.6 +
          Math.abs(row.localIncome - target.localIncome) / 30000 +
          (row.neighborhood === target.neighborhood ? 0 : 1.8) +
          (row.propertyType === target.propertyType ? 0 : 1.2);
        return { ...row, distance };
      })
      .sort((a, b) => a.distance - b.distance)
      .slice(0, count);
  }

  function populateSelect(selectId, items) {
    const select = document.getElementById(selectId);
    items.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.name;
      option.textContent = item.name;
      select.appendChild(option);
    });
  }

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function renderTableRows(targetId, rows, mapper) {
    const body = document.getElementById(targetId);
    body.innerHTML = "";
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      mapper(row).forEach((cellValue) => {
        const td = document.createElement("td");
        td.textContent = cellValue;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  function prepareCanvas(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    return { ctx, width, height };
  }

  function drawBarChart(canvasId, items, options) {
    const canvas = document.getElementById(canvasId);
    const state = prepareCanvas(canvas);
    const ctx = state.ctx;
    const width = state.width;
    const height = state.height;
    ctx.clearRect(0, 0, width, height);

    const padding = 36;
    const chartHeight = height - padding * 2;
    const chartWidth = width - padding * 2;
    const maxValue = Math.max(...items.map((item) => item.value));
    const barWidth = chartWidth / items.length - 12;

    ctx.strokeStyle = options.axisColor || "rgba(24, 36, 31, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i += 1) {
      const y = padding + (chartHeight / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    items.forEach((item, index) => {
      const x = padding + index * (barWidth + 12);
      const barHeight = (item.value / maxValue) * (chartHeight - 16);
      const y = height - padding - barHeight;
      const gradient = ctx.createLinearGradient(0, y, 0, height - padding);
      gradient.addColorStop(0, options.topColor);
      gradient.addColorStop(1, options.bottomColor);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 14);
      ctx.fill();

      ctx.fillStyle = "#3b4c43";
      ctx.font = "12px Aptos";
      ctx.save();
      ctx.translate(x + barWidth / 2, height - 12);
      ctx.rotate(-0.45);
      ctx.textAlign = "right";
      ctx.fillText(item.label, 0, 0);
      ctx.restore();
    });
  }

  function drawScatterChart(canvasId, points, options = {}) {
    const canvas = document.getElementById(canvasId);
    const state = prepareCanvas(canvas);
    const ctx = state.ctx;
    const width = state.width;
    const height = state.height;
    ctx.clearRect(0, 0, width, height);

    const padding = 44;
    const maxValue = Math.max(...points.map((point) => Math.max(point.actual, point.predicted)));
    const scaleX = (value) => padding + (value / maxValue) * (width - padding * 2);
    const scaleY = (value) => height - padding - (value / maxValue) * (height - padding * 2);

    ctx.strokeStyle = options.axisColor || "rgba(24, 36, 31, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.lineTo(width - padding, padding);
    ctx.stroke();

    ctx.strokeStyle = options.diagonalColor || "rgba(35, 106, 100, 0.4)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(padding, height - padding);
    ctx.lineTo(width - padding, padding);
    ctx.stroke();
    ctx.setLineDash([]);

    points.forEach((point) => {
      ctx.fillStyle = options.pointColor || "rgba(201, 111, 60, 0.6)";
      ctx.beginPath();
      ctx.arc(scaleX(point.actual), scaleY(point.predicted), 4, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = options.labelColor || "#53635a";
    ctx.font = "12px Aptos";
    ctx.fillText("Actual Price", width / 2 - 24, height - 10);
    ctx.save();
    ctx.translate(16, height / 2 + 20);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Predicted Price", 0, 0);
    ctx.restore();
  }

  function collectFormRow() {
    const neighborhood = document.getElementById("neighborhood").value;
    const propertyType = document.getElementById("propertyType").value;
    return {
      area: Number(document.getElementById("area").value),
      bedrooms: Number(document.getElementById("bedrooms").value),
      bathrooms: Number(document.getElementById("bathrooms").value),
      age: Number(document.getElementById("age").value),
      distanceToMetro: Number(document.getElementById("distanceToMetro").value),
      schoolRating: Number(document.getElementById("schoolRating").value),
      crimeIndex: Number(document.getElementById("crimeIndex").value),
      lotSize: Number(document.getElementById("lotSize").value),
      garageSpaces: Number(document.getElementById("garageSpaces").value),
      localIncome: Number(document.getElementById("localIncome").value),
      energyScore: Number(document.getElementById("energyScore").value),
      neighborhood,
      propertyType,
      neighborhoodPremium: getNeighborhoodProfile(neighborhood).premium,
      propertyTypeFactor: getPropertyType(propertyType).factor
    };
  }

  function affordabilitySummary(prediction, income) {
    const threshold = income * 5.2;
    const ratio = prediction / Math.max(income, 1);
    if (prediction <= threshold) {
      return {
        grade: ratio < 4 ? "Comfortable" : "Manageable",
        note: `Price-to-income ratio is ${ratio.toFixed(1)}x, which is acceptable for this market.`
      };
    }
    return {
      grade: "Stretch",
      note: `Price-to-income ratio is ${ratio.toFixed(1)}x, so financing pressure may be high.`
    };
  }

  function investmentSummary(row, prediction, neighborhoodAvg) {
    let score = 0;
    score += row.schoolRating >= 8 ? 1 : 0;
    score += row.crimeIndex <= 3.5 ? 1 : 0;
    score += row.distanceToMetro <= 4.5 ? 1 : 0;
    score += prediction <= neighborhoodAvg * 1.02 ? 1 : 0;
    score += row.energyScore >= 7 ? 1 : 0;

    if (score >= 4) {
      return { grade: "A", note: "Strong candidate for appreciation and resale value." };
    }
    if (score >= 3) {
      return { grade: "B", note: "Balanced option with moderate upside and manageable risk." };
    }
    return { grade: "C", note: "Useful for academic comparison, but investment upside is weaker." };
  }

  function riskSummary(row) {
    if (row.crimeIndex > 5 || row.distanceToMetro > 9 || row.age > 35) {
      return { grade: "Elevated", note: "Older property or weaker location factors may affect price stability." };
    }
    if (row.crimeIndex > 3.5 || row.age > 20) {
      return { grade: "Moderate", note: "Some structural or locality variables could limit premium growth." };
    }
    return { grade: "Low", note: "Location quality and property condition support stable valuation." };
  }

  function contributionSummary(row, model) {
    const standardized = standardizeRow(row, model.scaler);
    return featureNames
      .map((feature, index) => ({
        feature,
        contribution: standardized[index] * model.coefficients[index]
      }))
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 5);
  }

  function renderContributions(items) {
    const container = document.getElementById("contribution-list");
    container.innerHTML = "";
    items.forEach((item) => {
      const entry = document.createElement("div");
      entry.className = "contribution-item";

      const label = document.createElement("span");
      label.className = "contribution-name";
      label.textContent = item.feature;

      const value = document.createElement("strong");
      value.className = "contribution-value";
      value.textContent = `${item.contribution >= 0 ? "+" : "-"}${formatCompactCurrency(Math.abs(item.contribution))}`;

      const bar = document.createElement("div");
      bar.className = "contribution-bar";
      const fill = document.createElement("div");
      fill.className = `contribution-fill ${item.contribution >= 0 ? "positive" : "negative"}`;
      fill.style.width = `${Math.min(Math.abs(item.contribution) / 140000 * 100, 100)}%`;
      bar.appendChild(fill);

      entry.appendChild(label);
      entry.appendChild(value);
      entry.appendChild(bar);
      container.appendChild(entry);
    });
  }

  const dataset = generateDataset(1200);
  const split = splitDataset(dataset, 0.2);
  const model = trainRidgeRegression(split.train, 1.4);
  const metrics = evaluateModel(model, split.test);
  const importances = featureImportances(model).slice(0, 7);
  const neighborhoodAverages = neighborhoodSummary(dataset);
  const overallMedian = median(dataset.map((item) => item.price));
  const currentYear = new Date().getFullYear();
  const forecastConsensus = 2.6;

  function renderDashboard() {
    setText("forecast-year-title", `${currentYear} Home Price Forecasts`);
    setText("forecast-consensus", `${forecastConsensus.toFixed(1)}%`);
    setText("forecast-r2", metrics.r2.toFixed(3));
    setText("forecast-sample", metrics.scored.length.toString());
    setText("hero-model", "Ridge Regression");
    setText("hero-records", dataset.length.toString());
    setText("hero-r2", metrics.r2.toFixed(3));
    setText("hero-mae", formatCurrency(metrics.mae));
    setText("hero-avg", formatCompactCurrency(dataset.reduce((sum, row) => sum + row.price, 0) / dataset.length));
    setText("rmse", formatCurrency(metrics.rmse));
    setText("median-price", formatCurrency(overallMedian));
    setText("premium-zone", neighborhoodAverages[0].name);
    setText("budget-zone", neighborhoodAverages[neighborhoodAverages.length - 1].name);

    drawBarChart(
      "feature-chart",
      importances.map((item) => ({ label: item.feature, value: item.impact })),
      { topColor: "#236a64", bottomColor: "#79b9af" }
    );

    drawScatterChart(
      "scatter-chart",
      metrics.scored.slice(0, 120).map((row) => ({ actual: row.price, predicted: row.predicted }))
    );
    drawBarChart(
      "neighborhood-chart",
      neighborhoodAverages.map((item) => ({ label: item.name, value: item.averagePrice })),
      { topColor: "#c96f3c", bottomColor: "#efb58f" }
    );

    renderTableRows(
      "dataset-body",
      dataset.slice(0, 8),
      (row) => [
        row.id,
        row.neighborhood,
        row.area.toString(),
        row.schoolRating.toFixed(1),
        formatCompactCurrency(row.localIncome),
        formatCurrency(row.price)
      ]
    );
  }

  function updatePrediction() {
    const row = collectFormRow();
    const prediction = predictPrice(model, row);
    const comparables = getComparables(row, dataset, 5);
    const avgComparable = comparables.reduce((sum, item) => sum + item.price, 0) / comparables.length;
    const neighborhoodAvg = neighborhoodAverages.find((item) => item.name === row.neighborhood).averagePrice;
    const position = prediction >= neighborhoodAvg ? "Above neighborhood average" : "Below neighborhood average";
    const trend = neighborhoodAvg > overallMedian ? "High-demand zone" : "Value-growth zone";
    const affordability = affordabilitySummary(prediction, row.localIncome);
    const investment = investmentSummary(row, prediction, neighborhoodAvg);
    const risk = riskSummary(row);

    setText("predicted-price", formatCurrency(prediction));
    setText(
      "price-band",
      `Expected transaction range: ${formatCurrency(prediction - metrics.mae)} to ${formatCurrency(prediction + metrics.mae)}`
    );
    setText("market-position", `Market position: ${position}`);
    setText("best-neighborhood", `Neighborhood trend: ${trend}`);
    setText("affordability-score", affordability.grade);
    setText("affordability-note", affordability.note);
    setText("investment-grade", investment.grade);
    setText("investment-note", investment.note);
    setText("risk-outlook", risk.grade);
    setText("risk-note", risk.note);

    renderContributions(contributionSummary(row, model));

    renderTableRows(
      "comparables-body",
      comparables,
      (item) => [
        item.id,
        item.neighborhood,
        item.propertyType,
        item.area.toString(),
        item.bedrooms.toString(),
        item.bathrooms.toFixed(1),
        formatCurrency(item.price)
      ]
    );

    document.querySelector(".prediction-output").style.boxShadow =
      prediction > avgComparable
        ? "0 16px 40px rgba(35, 106, 100, 0.16)"
        : "0 16px 40px rgba(201, 111, 60, 0.16)";
  }

  populateSelect("neighborhood", neighborhoodProfiles);
  populateSelect("propertyType", propertyTypes);
  document.getElementById("neighborhood").value = "Hillcrest";
  document.getElementById("propertyType").value = "Detached";

  renderDashboard();
  updatePrediction();

  document.getElementById("prediction-form").addEventListener("submit", (event) => {
    event.preventDefault();
    updatePrediction();
  });

  window.addEventListener("resize", () => {
    renderDashboard();
    updatePrediction();
  });
})();



