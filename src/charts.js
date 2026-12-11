/**
 * @file RocketMind SVG Chart Engine
 * Lightweight, accessible, dependency-free vector visualization generator.
 * Produces crisp SVG graphics with readable axes, ticks, zero-reference lines,
 * and keyboard-accessible tooltips.
 */

import { formatNum, getPolicy } from "./data.js";

/**
 * Creates an accessible SVG bar chart comparing metric values across policies.
 * @param {Array<{ id: string, label: string, value: number, std?: number, color: string }>} items
 * @param {Object} options
 * @param {string} options.metricLabel
 * @param {string} options.unit
 * @param {boolean} [options.showStd=false]
 * @param {number} [options.forcedMax]
 * @returns {string} SVG HTML string
 */
export function createPolicyBarChart(items, { metricLabel = "Mean Return", unit = "", showStd = false, forcedMax } = {}) {
  if (!items || items.length === 0) {
    return `<div class="chart-empty" role="status">No policies selected for comparison. Please check at least one policy above.</div>`;
  }

  const width = 640;
  const barHeight = 34;
  const gap = 18;
  const topPadding = 26;
  const bottomPadding = 44;
  const leftPadding = 130;
  const rightPadding = 80;
  const innerWidth = width - leftPadding - rightPadding;
  const height = topPadding + items.length * (barHeight + gap) + bottomPadding;

  // Calculate maximum bound (axis starts at 0 to keep comparisons honest)
  let maxVal = forcedMax || Math.max(...items.map((i) => i.value + (showStd && i.std ? i.std : 0)));
  // Round up to nice tick
  maxVal = Math.ceil(maxVal / 50) * 50;
  if (maxVal < 100) maxVal = 100;

  // 4 or 5 tick marks
  const tickCount = 4;
  const ticks = [];
  for (let i = 0; i <= tickCount; i++) {
    ticks.push((maxVal / tickCount) * i);
  }

  const scaleX = (val) => (Math.max(0, val) / maxVal) * innerWidth;

  // Grid lines and ticks
  const gridLines = ticks
    .map((tick) => {
      const x = leftPadding + scaleX(tick);
      return `
        <line x1="${x}" y1="${topPadding - 4}" x2="${x}" y2="${height - bottomPadding}" stroke="var(--chart-grid)" stroke-dasharray="2,2" stroke-width="1" />
        <text x="${x}" y="${height - bottomPadding + 18}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="10">${Math.round(tick)}</text>
      `;
    })
    .join("");

  // Bars
  const bars = items
    .map((item, index) => {
      const y = topPadding + index * (barHeight + gap);
      const barW = Math.max(2, scaleX(item.value));
      const fullPolicy = getPolicy(item.id);
      const color = item.color || fullPolicy?.color || "var(--cyan)";
      const formattedVal = formatNum(item.value, 2);
      const tooltipText = `${item.label}: ${formattedVal}${unit ? " " + unit : ""}${showStd && item.std ? ` ± ${formatNum(item.std, 2)} SD` : ""}`;

      let errorBar = "";
      if (showStd && item.std) {
        const stdLow = Math.max(0, item.value - item.std);
        const stdHigh = item.value + item.std;
        const xLow = leftPadding + scaleX(stdLow);
        const xHigh = leftPadding + scaleX(stdHigh);
        const centerY = y + barHeight / 2;
        errorBar = `
          <line x1="${xLow}" y1="${centerY}" x2="${xHigh}" y2="${centerY}" stroke="var(--text)" stroke-width="2" opacity="0.85" />
          <line x1="${xLow}" y1="${centerY - 5}" x2="${xLow}" y2="${centerY + 5}" stroke="var(--text)" stroke-width="2" opacity="0.85" />
          <line x1="${xHigh}" y1="${centerY - 5}" x2="${xHigh}" y2="${centerY + 5}" stroke="var(--text)" stroke-width="2" opacity="0.85" />
        `;
      }

      return `
        <g class="chart-bar-group" tabindex="0" role="graphics-symbol" aria-label="${tooltipText}">
          <!-- Background hover track -->
          <rect x="${leftPadding}" y="${y}" width="${innerWidth}" height="${barHeight}" rx="4" fill="var(--chart-track)" />
          <!-- Animated bar -->
          <rect x="${leftPadding}" y="${y}" width="${barW}" height="${barHeight}" rx="4" fill="${color}" opacity="0.9">
            <title>${tooltipText}</title>
          </rect>
          ${errorBar}
          <!-- Label -->
          <text x="${leftPadding - 12}" y="${y + barHeight / 2 + 4}" text-anchor="end" fill="var(--text)" font-size="12" font-weight="600">${item.label}</text>
          <!-- Value Text -->
          <text x="${leftPadding + barW + 8}" y="${y + barHeight / 2 + 4}" text-anchor="start" fill="var(--text)" font-family="var(--font-mono)" font-size="11" font-weight="700">
            ${formattedVal}${showStd && item.std ? `<tspan fill="var(--muted)" font-size="9.5"> ±${formatNum(item.std, 1)}</tspan>` : ""}
          </text>
        </g>
      `;
    })
    .join("");

  return `
    <div class="chart-wrapper" role="region" aria-label="${metricLabel} comparison chart">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="false">
        <text x="${leftPadding}" y="14" fill="var(--muted)" font-size="10.5" font-family="var(--font-mono)" text-transform="uppercase" letter-spacing="0.08em">${metricLabel} ${unit ? `(${unit})` : ""}</text>
        ${gridLines}
        <line x1="${leftPadding}" y1="${topPadding - 4}" x2="${leftPadding}" y2="${height - bottomPadding}" stroke="var(--line)" stroke-width="1.5" />
        <line x1="${leftPadding}" y1="${height - bottomPadding}" x2="${leftPadding + innerWidth}" y2="${height - bottomPadding}" stroke="var(--line)" stroke-width="1.5" />
        ${bars}
      </svg>
      <div class="chart-axis-caption">
        <span>0 ${unit} (Standardized ground zero)</span>
        <span>Axis starts at 0 to avoid exaggerating differences</span>
      </div>
    </div>
  `;
}

/**
 * Creates a Forest Plot (Confidence Interval Plot) for Paired Differences.
 * Features a vertical dashed reference line at 0 (null difference), error whiskers, and point estimates.
 * @param {Array<{ id: string, label: string, mean: number, ci: [number, number], color?: string }>} items
 * @returns {string} SVG HTML string
 */
export function createForestPlot(items) {
  const width = 640;
  const rowHeight = 44;
  const topPadding = 30;
  const bottomPadding = 48;
  const leftPadding = 120;
  const rightPadding = 100;
  const innerWidth = width - leftPadding - rightPadding;
  const height = topPadding + items.length * rowHeight + bottomPadding;

  const minX = -50;
  const maxX = 110;
  const span = maxX - minX;

  const scaleX = (val) => ((val - minX) / span) * innerWidth;
  const zeroX = leftPadding + scaleX(0);

  // Axis ticks: -50, -25, 0, +25, +50, +75, +100
  const ticks = [-50, -25, 0, 25, 50, 75, 100];
  const gridElements = ticks
    .map((tick) => {
      const x = leftPadding + scaleX(tick);
      const isZero = tick === 0;
      return `
        <line x1="${x}" y1="${topPadding - 4}" x2="${x}" y2="${height - bottomPadding}" 
              stroke="${isZero ? "var(--cyan)" : "var(--chart-grid)"}" 
              stroke-dasharray="${isZero ? "4,4" : "2,2"}" 
              stroke-width="${isZero ? "1.8" : "1"}" 
              opacity="${isZero ? "0.9" : "0.5"}" />
        <text x="${x}" y="${height - bottomPadding + 18}" text-anchor="middle" 
              fill="${isZero ? "var(--cyan)" : "var(--muted)"}" 
              font-family="var(--font-mono)" font-size="10" font-weight="${isZero ? "700" : "400"}">
          ${tick > 0 ? "+" + tick : tick}
        </text>
      `;
    })
    .join("");

  const rows = items
    .map((item, index) => {
      const y = topPadding + index * rowHeight + rowHeight / 2;
      const xMean = leftPadding + scaleX(item.mean);
      const xLow = leftPadding + scaleX(item.ci[0]);
      const xHigh = leftPadding + scaleX(item.ci[1]);
      const isPositive = item.mean >= 0;
      const color = isPositive ? "var(--cyan)" : "var(--orange)";
      const formattedDiff = (item.mean > 0 ? "+" : "") + formatNum(item.mean, 2);
      const ariaLabel = `${item.label}: Mean paired difference ${formattedDiff}, Bootstrap 95% CI [${formatNum(item.ci[0], 2)}, ${formatNum(item.ci[1], 2)}]`;

      return `
        <g class="ci-plot-row" tabindex="0" role="graphics-symbol" aria-label="${ariaLabel}">
          <!-- Row highlight background -->
          <rect x="${leftPadding - 8}" y="${y - rowHeight / 2 + 4}" width="${innerWidth + 16}" height="${rowHeight - 8}" rx="4" fill="var(--chart-track)" opacity="0.3" />
          <!-- Label -->
          <text x="${leftPadding - 16}" y="${y + 4}" text-anchor="end" fill="var(--text)" font-size="12" font-weight="600">${item.label}</text>
          <!-- CI bar -->
          <line x1="${xLow}" y1="${y}" x2="${xHigh}" y2="${y}" stroke="${color}" stroke-width="3" stroke-linecap="round" />
          <!-- CI Whiskers -->
          <line x1="${xLow}" y1="${y - 6}" x2="${xLow}" y2="${y + 6}" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
          <line x1="${xHigh}" y1="${y - 6}" x2="${xHigh}" y2="${y + 6}" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
          <!-- Mean Point Marker -->
          <circle cx="${xMean}" cy="${y}" r="5.5" fill="${color}" stroke="var(--panel)" stroke-width="2.5">
            <title>${ariaLabel}</title>
          </circle>
          <!-- Value readout -->
          <text x="${leftPadding + innerWidth + 14}" y="${y + 4}" text-anchor="start" fill="${color}" font-family="var(--font-mono)" font-size="11" font-weight="700">
            ${formattedDiff}
          </text>
        </g>
      `;
    })
    .join("");

  return `
    <div class="chart-wrapper" role="region" aria-label="Bootstrap 95% Confidence Interval Forest Plot">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img">
        <text x="${leftPadding}" y="14" fill="var(--muted)" font-size="10.5" font-family="var(--font-mono)" text-transform="uppercase" letter-spacing="0.08em">Mean Paired Difference (Δ Return vs Baseline)</text>
        ${gridElements}
        <line x1="${leftPadding}" y1="${height - bottomPadding}" x2="${leftPadding + innerWidth}" y2="${height - bottomPadding}" stroke="var(--line)" stroke-width="1.5" />
        ${rows}
      </svg>
      <div class="forest-plot-legend">
        <span class="legend-item"><span class="legend-swatch cyan"></span>C1 / D2 (Superior to Baseline)</span>
        <span class="legend-item"><span class="legend-swatch orange"></span>D1 (Inferior to Baseline)</span>
        <span class="legend-item"><span class="legend-zero-line"></span>Zero Reference (No Difference)</span>
      </div>
    </div>
  `;
}

/**
 * Creates a grouped bar visualization comparing multiple policies across trajectory metrics.
 * @param {Array<{ id: string, short: string, color: string }>} policiesList
 * @param {Array<{ label: string, unit: string, values: { [key: string]: number } }>} metrics
 * @returns {string} SVG HTML string
 */
export function createTrajectoryComparisonChart(policiesList, metrics) {
  const width = 640;
  const groupHeight = 104;
  const topPadding = 20;
  const bottomPadding = 30;
  const leftPadding = 80;
  const rightPadding = 70;
  const innerWidth = width - leftPadding - rightPadding;
  const height = topPadding + metrics.length * groupHeight + bottomPadding;

  const content = metrics
    .map((m, mIdx) => {
      const groupY = topPadding + mIdx * groupHeight;
      const maxVal = Math.max(...policiesList.map((p) => m.values[p.id] || 0));
      const subBarHeight = 11;
      const subBarGap = 5;

      const subBars = policiesList
        .map((p, pIdx) => {
          const val = m.values[p.id] || 0;
          const y = groupY + 28 + pIdx * (subBarHeight + subBarGap);
          const barW = maxVal > 0 ? (val / maxVal) * innerWidth : 0;
          const formatted = m.unit === "%" ? formatNum(val, 2) + "%" : formatNum(val, 1) + " " + m.unit;

          return `
            <g class="sub-bar" tabindex="0" role="graphics-symbol" aria-label="${p.short}: ${formatted}">
              <!-- Policy Code -->
              <text x="${leftPadding - 10}" y="${y + subBarHeight - 1}" text-anchor="end" fill="var(--text-secondary)" font-size="10" font-weight="600">${p.short}</text>
              <!-- Background track -->
              <rect x="${leftPadding}" y="${y}" width="${innerWidth}" height="${subBarHeight}" rx="3" fill="var(--chart-track)" />
              <!-- Bar fill -->
              <rect x="${leftPadding}" y="${y}" width="${Math.max(2, barW)}" height="${subBarHeight}" rx="3" fill="${p.color}" opacity="0.9">
                <title>${p.short}: ${formatted}</title>
              </rect>
              <!-- Value text -->
              <text x="${leftPadding + Math.max(2, barW) + 8}" y="${y + subBarHeight - 1}" fill="var(--text)" font-family="var(--font-mono)" font-size="9.5" font-weight="600">${formatted}</text>
            </g>
          `;
        })
        .join("");

      return `
        <g class="metric-group">
          <!-- Metric label at top of group to avoid horizontal clipping -->
          <text x="${leftPadding}" y="${groupY + 14}" text-anchor="start" fill="var(--text)" font-size="11.5" font-weight="700">${m.label} <tspan fill="var(--muted)" font-family="var(--font-mono)" font-size="10">(${m.unit})</tspan></text>
          ${subBars}
          <line x1="${leftPadding - 20}" y1="${groupY + groupHeight - 4}" x2="${leftPadding + innerWidth + rightPadding}" y2="${groupY + groupHeight - 4}" stroke="var(--chart-grid)" stroke-width="0.8" />
        </g>
      `;
    })
    .join("");

  return `
    <div class="chart-wrapper" role="region" aria-label="Trajectory Diagnostics Comparative Chart">
      <svg class="chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img">
        ${content}
      </svg>
      <div class="forest-plot-legend" style="margin-top: 10px;">
        ${policiesList.map((p) => `<span class="legend-item"><span class="legend-swatch" style="background:${p.color}"></span>${p.short}</span>`).join("")}
      </div>
    </div>
  `;
}
