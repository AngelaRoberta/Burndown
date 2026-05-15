const DONE_STATUSES = new Set(["Closed", "Done", "Resolved"]);
const BLITE_DONE_STATUSES = new Set(["Verified Test", "Verified Stage"]);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const sprintSelect = document.querySelector("#sprint-select");
const chart = document.querySelector("#burndown-chart");

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric"
});

function isBLite(issue) {
  return /b\.\s*lite/i.test(issue.summary);
}

function completionDate(issue) {
  if (DONE_STATUSES.has(issue.status)) return issue.completedAt || issue.statusChangedAt;
  if (isBLite(issue) && BLITE_DONE_STATUSES.has(issue.status)) {
    return issue.statusChangedAt || issue.completedAt || new Date().toISOString();
  }
  return null;
}

function dayRange(startIso, endIso) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const days = [];
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  const final = new Date(end);
  final.setHours(0, 0, 0, 0);

  while (cursor <= final) {
    days.push(new Date(cursor));
    cursor.setTime(cursor.getTime() + MS_PER_DAY);
  }
  return days;
}

function endOfDay(date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function calculateSeries(sprint) {
  const days = dayRange(sprint.start, sprint.end);
  const total = sprint.issues.reduce((sum, issue) => sum + Number(issue.points || 0), 0);
  const completedIssues = sprint.issues
    .map((issue) => ({ ...issue, completedAtDate: completionDate(issue) }))
    .filter((issue) => issue.completedAtDate)
    .map((issue) => ({ ...issue, completedAtDate: new Date(issue.completedAtDate) }));

  return days.map((day, index) => {
    const complete = completedIssues
      .filter((issue) => issue.completedAtDate <= endOfDay(day))
      .reduce((sum, issue) => sum + Number(issue.points || 0), 0);
    const ideal = total - (total * index) / Math.max(days.length - 1, 1);

    return {
      date: day,
      remaining: Math.max(total - complete, 0),
      ideal: Math.max(ideal, 0)
    };
  });
}

function pointFor(value, index, count, max, box) {
  const x = box.left + (box.width * index) / Math.max(count - 1, 1);
  const y = box.top + box.height - (box.height * value) / Math.max(max, 1);
  return { x, y };
}

function pathFrom(points) {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ");
}

function areaFrom(points, box) {
  if (!points.length) return "";
  const last = points[points.length - 1];
  const first = points[0];
  return `${pathFrom(points)} L ${last.x.toFixed(2)} ${box.top + box.height} L ${first.x.toFixed(2)} ${box.top + box.height} Z`;
}

function renderChart(sprint) {
  const series = calculateSeries(sprint);
  const total = sprint.issues.reduce((sum, issue) => sum + Number(issue.points || 0), 0);
  const customIssues = sprint.issues.filter(
    (issue) => isBLite(issue) && BLITE_DONE_STATUSES.has(issue.status)
  );
  const complete = sprint.issues.reduce((sum, issue) => {
    return completionDate(issue) ? sum + Number(issue.points || 0) : sum;
  }, 0);

  document.querySelector("#total-points").textContent = total;
  document.querySelector("#remaining-points").textContent = total - complete;
  document.querySelector("#complete-points").textContent = complete;
  document.querySelector("#custom-count").textContent = customIssues.length;
  document.querySelector("#sprint-range").textContent =
    `${formatDate.format(new Date(sprint.start))} - ${formatDate.format(new Date(sprint.end))}`;
  document.querySelector("#issue-count").textContent = `${sprint.issues.length} issues`;

  const width = 1120;
  const height = 520;
  const box = { left: 76, top: 58, width: 980, height: 360 };
  const yMax = Math.ceil(total / 10) * 10 || 10;
  const remainingPoints = series.map((entry, index) =>
    pointFor(entry.remaining, index, series.length, yMax, box)
  );
  const idealPoints = series.map((entry, index) =>
    pointFor(entry.ideal, index, series.length, yMax, box)
  );

  const yTicks = Array.from({ length: 6 }, (_, index) => (yMax * index) / 5);
  const xTickEvery = Math.max(Math.ceil(series.length / 7), 1);
  const xTicks = series.filter((_, index) => index % xTickEvery === 0 || index === series.length - 1);

  chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  chart.innerHTML = `
    <title id="chart-title">${sprint.name} burndown</title>
    <desc id="chart-desc">Remaining story points over time with a custom B.Lite Verified Test and Verified Stage completion rule.</desc>
    <rect x="0" y="0" width="${width}" height="${height}" fill="rgba(4, 18, 9, 0.2)" />
    ${yTicks
      .map((tick) => {
        const y = pointFor(tick, 0, 1, yMax, box).y;
        return `
          <line class="grid-line" x1="${box.left}" x2="${box.left + box.width}" y1="${y}" y2="${y}" />
          <text class="tick-label" x="${box.left - 18}" y="${y + 4}" text-anchor="end">${Math.round(tick)}</text>
        `;
      })
      .join("")}
    ${xTicks
      .map((entry) => {
        const index = series.indexOf(entry);
        const point = pointFor(0, index, series.length, yMax, box);
        return `<text class="tick-label" x="${point.x}" y="${box.top + box.height + 34}" text-anchor="middle">${formatDate.format(entry.date)}</text>`;
      })
      .join("")}
    <line class="axis-line" x1="${box.left}" x2="${box.left}" y1="${box.top}" y2="${box.top + box.height}" />
    <line class="axis-line" x1="${box.left}" x2="${box.left + box.width}" y1="${box.top + box.height}" y2="${box.top + box.height}" />
    <path class="remaining-area" d="${areaFrom(remainingPoints, box)}" />
    <path class="ideal-line" d="${pathFrom(idealPoints)}" />
    <path class="remaining-line" d="${pathFrom(remainingPoints)}" />
    ${remainingPoints
      .map((point, index) => {
        const entry = series[index];
        return `<circle class="point"><title>${formatDate.format(entry.date)}: ${entry.remaining} remaining</title><animate attributeName="r" from="0" to="5" dur="220ms" fill="freeze" /></circle>`
          .replace("<circle", `<circle cx="${point.x}" cy="${point.y}"`);
      })
      .join("")}
    <g class="legend" transform="translate(${box.left}, 28)">
      <circle class="legend-dot remaining" cx="0" cy="0" r="5"></circle>
      <text x="12" y="4">Remaining</text>
      <circle class="legend-dot ideal" cx="116" cy="0" r="5"></circle>
      <text x="128" y="4">Ideal</text>
    </g>
    <text class="axis" x="${box.left}" y="${height - 20}">Sprint day</text>
    <text class="axis" x="22" y="${box.top + box.height / 2}" transform="rotate(-90 22 ${box.top + box.height / 2})" text-anchor="middle">Story points</text>
  `;
}

function init() {
  const availableSprints = window.WEBCON_SPRINTS.filter((sprint) => sprint.state !== "closed");

  availableSprints.forEach((sprint) => {
    const option = document.createElement("option");
    option.value = sprint.id;
    option.textContent = sprint.name;
    sprintSelect.append(option);
  });

  sprintSelect.addEventListener("change", () => {
    const sprint = availableSprints.find((entry) => entry.id === sprintSelect.value);
    renderChart(sprint);
  });

  renderChart(availableSprints[0]);
}

init();
