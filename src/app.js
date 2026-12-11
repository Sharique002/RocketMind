/**
 * @file RocketMind Application Controller
 * Premium AI research dashboard presenting recorded PPO reward-shaping experiments.
 * Follows strict scientific accuracy, separation of concerns, and full accessibility.
 */

import {
  caseStudy,
  experimentMeta,
  formatNum,
  futureWork,
  getPolicy,
  limitations,
  oneLegThreshold,
  pairedResults,
  policies,
  researchFindings,
  trajectoryMetrics
} from "./data.js";

import {
  createForestPlot,
  createPolicyBarChart,
  createTrajectoryComparisonChart
} from "./charts.js";

import {
  loadManifest,
  loadTrajectory,
  filterEpisodes
} from "./flightHistory.js";

import {
  LanderSimulation
} from "./simulation.js";

const app = document.querySelector("#app");

/**
 * Global instance for canvas simulation
 */
let simulationInstance = null;

/**
 * State management for flight replay and simulation controls
 */
const replayState = {
  primaryPolicy: "d2",
  primarySeed: 10000,
  comparisonEnabled: false,
  comparisonPolicy: "baseline",
  primaryTrajectory: null,
  comparisonTrajectory: null,
  speed: 1.0,
  manifest: null,
  browserPolicy: "all",
  browserOutcome: "all",
  browserReplayOnly: false,
  browserSearch: "",
  browserPage: 1,
  pageSize: 15
};

/**
 * State management for interactive explorer controls.
 */
const state = {
  selectedPolicies: ["baseline", "c1", "d1", "d2"],
  metric: "mean", // 'mean' | 'median'
  showStd: false,
  activeDetailPolicy: null,
  activeTab: "summary"
};

/**
 * Helper to render section headers with research metadata eyebrows.
 */
function renderHeader(eyebrow, title, copy) {
  return `
    <header class="section-head">
      <div class="section-head-title">
        <span class="eyebrow">${eyebrow}</span>
        <h2>${title}</h2>
      </div>
      ${copy ? `<p class="section-head-copy">${copy}</p>` : ""}
    </header>
  `;
}

/**
 * Research Overview Page
 */
function renderOverview() {
  const chartItems = policies.map((p) => ({
    id: p.id,
    label: p.short,
    value: p.mean,
    std: p.std,
    color: p.color
  }));

  return `
    <div class="page" id="view-overview">
      <!-- Hero Section -->
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <div class="hero-status-pill">
            <span class="pulse-indicator" aria-hidden="true"></span>
            <span>Recorded Experiment Archive · LunarLander-v3</span>
          </div>
          <h1 id="hero-title">Teaching an AI to Land a Rocket — and Understanding Why It Succeeds or Fails.</h1>
          <p class="lede">
            A reinforcement-learning research evaluation examining how different reward designs alter the observed performance and behavior of PPO agents in Gymnasium <code>LunarLander-v3</code>.
          </p>

          <div class="epistemic-distinctions" role="note" aria-label="Methodological boundaries">
            <div class="distinction-tag">
              <strong>Training vs Eval Reward:</strong> Evaluated strictly on original environment reward without shaping wrappers.
            </div>
            <div class="distinction-tag">
              <strong>Observed vs Causal:</strong> Reflects single recorded training seeds (seed 42), not replicated causal laws.
            </div>
          </div>

          <div class="actions">
            <a class="button primary" href="#experiments">
              <span>Explore Experiments</span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 12L10 8L6 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </a>
            <a class="button" href="#methodology">View Methodology</a>
            <a class="button ghost" href="#analysis">Statistical Analysis</a>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="lander-stage">
            <div class="trajectory-arc"></div>
            <div class="trajectory-arc secondary"></div>
            <div class="landing-pad">
              <span class="pad-light left"></span>
              <span class="pad-bar">TARGET PAD</span>
              <span class="pad-light right"></span>
            </div>
            <div class="lander-craft">
              <div class="craft-body"></div>
              <div class="craft-cockpit"></div>
              <div class="craft-leg leg-left"></div>
              <div class="craft-leg leg-right"></div>
              <div class="craft-thruster"></div>
            </div>
          </div>
          <div class="art-caption">
            <span class="craft-badge">Gymnasium LunarLander-v3</span>
            <span class="audit-note">RECORDED EXPERIMENTS · NOT LIVE SIMULATION</span>
          </div>
        </div>
      </section>

      <!-- Key Research Metrics -->
      ${renderHeader(
        "Evaluation Snapshot",
        "Rigorous Benchmark Parameters",
        "Deterministic evaluation across 100 common reset seeds. All figures are verified experiment results, not live telemetry."
      )}
      <div class="metric-grid">
        <article class="metric-card">
          <span class="eyebrow">Evaluated Policies</span>
          <div class="metric-value">4</div>
          <p class="metric-label">Baseline, C1, D1, D2</p>
          <span class="metric-subtext">Common MLP [64, 64] architecture</span>
        </article>

        <article class="metric-card">
          <span class="eyebrow">Evaluation Episodes</span>
          <div class="metric-value">100</div>
          <p class="metric-label">Per policy on common seeds</p>
          <span class="metric-subtext">Deterministic seeds 10000–10099</span>
        </article>

        <article class="metric-card">
          <span class="eyebrow">Training Budget</span>
          <div class="metric-value">1,000,000</div>
          <p class="metric-label">Timesteps per policy</p>
          <span class="metric-subtext">Recorded single training seed (42)</span>
        </article>

        <article class="metric-card highlight">
          <span class="eyebrow">Top Mean Return (C1)</span>
          <div class="metric-value">234.99</div>
          <p class="metric-label">Original environment reward</p>
          <span class="metric-subtext">91% episodes scoring ≥ 200</span>
        </article>
      </div>

      <!-- Model Performance Overview -->
      ${renderHeader(
        "Performance Overview",
        "Observed Policy Comparison",
        "Comparative evaluation return across the four policies. The horizontal axis starts at zero to ensure fair visual proportion."
      )}
      <div class="two-col">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3>Mean Evaluation Return</h3>
              <p class="panel-subtitle">Original environment reward · Deterministic evaluation (100 seeds)</p>
            </div>
            <a href="#experiments" class="small-link">Interactive explorer →</a>
          </div>
          ${createPolicyBarChart(chartItems, { metricLabel: "Mean Return", unit: "pts", showStd: false })}
        </div>

        <div class="panel">
          <h3>Summary Evaluation Table</h3>
          <p class="panel-subtitle">Original precision values recorded during final 4-model evaluation.</p>
          <div class="table-scroll-container">
            <table class="data-table" aria-label="Model evaluation metrics summary">
              <thead>
                <tr>
                  <th scope="col">Policy</th>
                  <th scope="col">Mean Return</th>
                  <th scope="col">Median Return</th>
                  <th scope="col">Std. Dev</th>
                  <th scope="col">≥ 200 Score</th>
                </tr>
              </thead>
              <tbody>
                ${policies
                  .map(
                    (p) => `
                  <tr>
                    <td>
                      <div class="policy-pill">
                        <span class="color-dot" style="background:${p.color}"></span>
                        <strong>${p.short}</strong>
                      </div>
                    </td>
                    <td class="num">${formatNum(p.mean, 2)}</td>
                    <td class="num">${formatNum(p.median, 2)}</td>
                    <td class="num muted-num">${formatNum(p.std, 2)}</td>
                    <td class="num highlight-num">${p.above200}%</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          <div class="footnote">
            <strong>Note:</strong> Episodes scoring ≥ 200 are conventional terminal landing candidates in LunarLander-v3, not independently verified physical landing confirmations.
          </div>
        </div>
      </div>

      <!-- Research Findings -->
      ${renderHeader(
        "Key Findings",
        "Three Concrete Observations",
        "Evidence drawn directly from recorded evaluation logs and paired statistical comparisons."
      )}
      <div class="findings-grid">
        ${researchFindings
          .map(
            (f) => `
          <article class="finding-card">
            <div class="finding-top">
              <span class="finding-number">${f.number}</span>
              <span class="badge ${f.number === "01" ? "badge-success" : f.number === "02" ? "badge-warning" : "badge-info"}">${f.badge}</span>
            </div>
            <span class="finding-tag">${f.tag}</span>
            <h3>${f.title}</h3>
            <p>${f.text}</p>
          </article>
        `
          )
          .join("")}
      </div>

      <!-- Methodology Teaser -->
      <section class="banner-panel" style="margin-top: 36px;">
        <div class="banner-content">
          <span class="eyebrow">Reproducibility & Evidence</span>
          <h3>Want to inspect how these figures were derived?</h3>
          <p>
            Review the exact PPO hyperparameters, seed ranges, diagnostic proxy definitions, and known archival boundaries in our methodology report.
          </p>
        </div>
        <a class="button primary" href="#methodology">View Full Methodology →</a>
      </section>
    </div>
  `;
}

/**
 * Interactive Flight Replay & Simulation View
 */
function renderReplay() {
  return `
    <div class="page" id="view-replay">
      <!-- Section Header -->
      ${renderHeader(
        "Interactive AI Simulation",
        "Gymnasium LunarLander-v3 Flight Telemetry & Trajectory Viewer",
        "Inspect real deterministic flight histories for trained PPO policies (Baseline, C1, D1, D2). Step through physical trajectories, observe synchronized Box2D state observations, compare two agents on identical evaluation seeds, and audit anomalous behaviors."
      )}

      <!-- Epistemic distinctions note -->
      <div class="epistemic-distinctions" role="note" aria-label="Simulation boundaries" style="margin-bottom: 24px;">
        <div class="distinction-tag">
          <strong>Replay Telemetry:</strong> All states, velocities, angles, and engine actions are strictly derived from recorded Gymnasium Box2D observations. No movement is fabricated or artificially smoothed.
        </div>
        <div class="distinction-tag">
          <strong>Verified Outcomes:</strong> Trajectories terminating at 1,000 steps are explicitly labeled TIME LIMIT; candidate touchdowns require terminal verification.
        </div>
      </div>

      <!-- Quick Preset Flight Case Studies -->
      <div class="preset-chip-list" role="group" aria-label="Preset flight highlights">
        <button type="button" class="preset-chip active" data-preset="d2-case">
          <span class="chip-dot"></span>
          <strong>D2 Seed 10000</strong> · Single-Leg Hover Anomaly
        </button>
        <button type="button" class="preset-chip" data-preset="c1-safe">
          <span class="chip-dot"></span>
          <strong>C1 Seed 10005</strong> · Fast Clean Touchdown
        </button>
        <button type="button" class="preset-chip" data-preset="baseline-standard">
          <span class="chip-dot"></span>
          <strong>Baseline Seed 10042</strong> · PPO Benchmark Landing
        </button>
        <button type="button" class="preset-chip" data-preset="d1-loiter">
          <span class="chip-dot"></span>
          <strong>D1 Seed 10002</strong> · Loitering Descent
        </button>
        <button type="button" class="preset-chip" data-preset="compare-c1-base">
          <span class="chip-dot"></span>
          <strong>Compare: C1 vs Baseline</strong> · Seed 10005
        </button>
      </div>

      <div class="simulation-layout">
        <!-- 2D Canvas Simulation Card -->
        <div class="simulation-card" id="sim-main-card">
          <!-- Top Toolbar -->
          <div class="simulation-toolbar-top">
            <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <label for="sim-pilot-select" style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--text-muted); font-weight: 600;">PILOT:</label>
                <select id="sim-pilot-select" class="browser-filter-select" style="padding: 4px 8px; font-size: 0.8rem;">
                  <option value="d2" selected>D2 (Hover Bonus + Shaping)</option>
                  <option value="c1">C1 (Potential-Based Shaping)</option>
                  <option value="baseline">Baseline (Standard PPO)</option>
                  <option value="d1">D1 (Loitering Penalty)</option>
                </select>
              </div>

              <div style="display: flex; align-items: center; gap: 8px;">
                <label for="sim-seed-select" style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--text-muted); font-weight: 600;">SEED:</label>
                <select id="sim-seed-select" class="browser-filter-select" style="padding: 4px 8px; font-size: 0.8rem;">
                  <option value="10000" selected>Seed 10000 [Replay Ready]</option>
                  <option value="10001">Seed 10001 [Replay Ready]</option>
                  <option value="10002">Seed 10002 [Replay Ready]</option>
                  <option value="10005">Seed 10005 [Replay Ready]</option>
                  <option value="10010">Seed 10010 [Replay Ready]</option>
                  <option value="10020">Seed 10020 [Replay Ready]</option>
                  <option value="10042">Seed 10042 [Replay Ready]</option>
                  <option value="10099">Seed 10099 [Replay Ready]</option>
                </select>
              </div>
            </div>

            <div style="display: flex; align-items: center; gap: 10px;">
              <span id="sim-outcome-badge" class="sim-status-badge in-flight">
                <span class="pulse-indicator" aria-hidden="true" style="width: 6px; height: 6px;"></span>
                IN FLIGHT
              </span>

              <button type="button" class="btn-ctrl" id="sim-fullscreen-btn" title="Toggle Fullscreen" aria-label="Toggle Fullscreen">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
              </button>
            </div>
          </div>

          <!-- Canvas Simulation Scene -->
          <div class="simulation-canvas-wrapper" id="sim-canvas-wrapper">
            <canvas id="simulation-canvas" class="simulation-canvas" width="800" height="480" aria-label="Gymnasium LunarLander 2D Flight Canvas"></canvas>
            <div id="sim-empty-overlay" class="simulation-empty-overlay" style="display: none;">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" style="margin-bottom: 8px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <h3>Full Per-Step Trajectory Not Archived</h3>
              <p id="sim-empty-msg">
                Full per-step trajectory files are archived for representative evaluation seeds (10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099). You can review the aggregate return and contact metrics in the Flight History Browser below, or select a recorded seed to view the simulation.
              </p>
              <button type="button" class="button primary" id="sim-empty-reset-btn">Load Seed 10000 Trajectory</button>
            </div>
          </div>

          <!-- Playback Controls Bar -->
          <div class="simulation-controls-bar">
            <!-- Timeline Scrubber -->
            <div class="timeline-scrubber-row">
              <input type="range" class="scrubber-slider" id="sim-scrubber" min="0" max="999" value="0" aria-label="Flight step timeline slider" />
              <span class="step-counter" id="sim-step-counter">Step 0 / 1000 (0.00s)</span>
            </div>

            <!-- Buttons & Speed Pills -->
            <div class="playback-buttons-row">
              <div class="playback-btn-group">
                <button type="button" class="btn-ctrl" id="sim-restart-btn" title="Restart Trajectory (0)" aria-label="Restart trajectory">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                </button>
                <button type="button" class="btn-ctrl" id="sim-prev-btn" title="Step Backward (-1)" aria-label="Step backward">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>
                </button>
                <button type="button" class="btn-ctrl btn-primary-play" id="sim-play-btn" title="Play / Pause Replay (Space)" aria-label="Play or pause flight replay">
                  <svg id="sim-play-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                </button>
                <button type="button" class="btn-ctrl" id="sim-next-btn" title="Step Forward (+1)" aria-label="Step forward">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
                </button>
              </div>

              <!-- Speed Multipliers -->
              <div class="speed-select-group" role="group" aria-label="Playback speed multipliers">
                <button type="button" class="speed-btn" data-speed="0.25">0.25x</button>
                <button type="button" class="speed-btn" data-speed="0.5">0.5x</button>
                <button type="button" class="speed-btn active" data-speed="1.0">1.0x</button>
                <button type="button" class="speed-btn" data-speed="2.0">2.0x</button>
                <button type="button" class="speed-btn" data-speed="4.0">4.0x</button>
              </div>

              <!-- Active Status Info -->
              <div class="sim-pilot-badge" id="sim-active-flight-badge">
                <span>D2 (Hover Bonus) · Seed 10000</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Real-Time Replay Telemetry Section -->
        <section class="telemetry-section" aria-labelledby="telemetry-heading">
          <div class="telemetry-header">
            <div class="telemetry-header-title">
              <span class="eyebrow">Flight Observation Vector</span>
              <h3 id="telemetry-heading">Replay Telemetry</h3>
              <p>Physical state variables and deterministic PPO action outputs for step <span id="telem-step-num" style="font-family: var(--font-mono); font-weight: 600; color: var(--cyan);">0</span>.</p>
            </div>
            <div>
              <span class="replay-badge">Deterministic Replay</span>
            </div>
          </div>

          <!-- Telemetry Grid -->
          <div class="telemetry-grid">
            <div class="telemetry-card">
              <span class="telemetry-card-label">Altitude (y)</span>
              <div class="telemetry-card-val"><span id="telem-y">1.412</span><span class="telemetry-card-unit">m</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Horizontal (x)</span>
              <div class="telemetry-card-val"><span id="telem-x">+0.000</span><span class="telemetry-card-unit">m</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Vertical Vel (vy)</span>
              <div class="telemetry-card-val"><span id="telem-vy">-0.120</span><span class="telemetry-card-unit">m/s</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Horizontal Vel (vx)</span>
              <div class="telemetry-card-val"><span id="telem-vx">+0.015</span><span class="telemetry-card-unit">m/s</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Pitch Angle (θ)</span>
              <div class="telemetry-card-val"><span id="telem-angle">-0.010</span><span class="telemetry-card-unit">rad</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Angular Vel (ω)</span>
              <div class="telemetry-card-val"><span id="telem-w">+0.002</span><span class="telemetry-card-unit">rad/s</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Left Leg Contact</span>
              <div class="telemetry-card-val"><span id="telem-leg-l" class="badge">FREE</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Right Leg Contact</span>
              <div class="telemetry-card-val"><span id="telem-leg-r" class="badge">FREE</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Step Reward (rt)</span>
              <div class="telemetry-card-val"><span id="telem-reward">-0.05</span></div>
            </div>
            <div class="telemetry-card">
              <span class="telemetry-card-label">Cumulative Return</span>
              <div class="telemetry-card-val"><span id="telem-return" style="color: var(--cyan);">+0.00</span></div>
            </div>
          </div>

          <!-- Thruster Activity Panel -->
          <div class="thrusters-panel">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-muted); font-weight: 600;">ACTIVE ACTION:</span>
              <span id="telem-action-name" style="font-family: var(--font-mono); font-size: 0.82rem; font-weight: 700; color: var(--text-primary);">0: NOOP (Coasting)</span>
            </div>

            <div class="thruster-nodes">
              <div class="thruster-node" id="thruster-left">
                <span class="thruster-dot"></span>
                <span>Left RCS</span>
              </div>
              <div class="thruster-node" id="thruster-main">
                <span class="thruster-dot"></span>
                <span>Main Engine</span>
              </div>
              <div class="thruster-node" id="thruster-right">
                <span class="thruster-dot"></span>
                <span>Right RCS</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Dual Pilot Comparative Section -->
        <section class="comparison-section" aria-labelledby="comparison-heading">
          <div class="comparison-toggle-row">
            <div>
              <span class="eyebrow">A/B Flight Investigation</span>
              <h3 id="comparison-heading" style="margin: 4px 0 2px;">Compare Two AI Pilots on the Same Seed</h3>
              <p style="font-size: 0.82rem; color: var(--text-muted); margin: 0;">Overlay trajectories and compare flight stability, descent rate, and fuel efficiency.</p>
            </div>

            <label class="toggle-checkbox" style="display: inline-flex; align-items: center; gap: 8px; cursor: pointer;">
              <input type="checkbox" id="sim-dual-toggle" />
              <span style="font-weight: 600; font-size: 0.88rem;">Enable Dual Overlay</span>
            </label>
          </div>

          <div id="comparison-drawer" style="display: none;">
            <div class="comparison-selectors">
              <div class="select-card">
                <label>Primary Pilot (Cyan)</label>
                <div id="comp-label-primary" style="font-family: var(--font-mono); font-size: 0.92rem; font-weight: 700; color: var(--cyan);">
                  D2 (Hover Bonus + Shaping)
                </div>
              </div>

              <div class="select-card">
                <label for="sim-comparison-pilot">Comparison Pilot (Violet)</label>
                <select id="sim-comparison-pilot">
                  <option value="baseline" selected>Baseline (Standard PPO)</option>
                  <option value="c1">C1 (Potential-Based Shaping)</option>
                  <option value="d1">D1 (Loitering Penalty)</option>
                  <option value="d2">D2 (Hover Bonus + Shaping)</option>
                </select>
              </div>
            </div>

            <!-- Comparative Metrics Cards -->
            <div class="comparison-metrics-grid">
              <div class="comparison-stat-card">
                <div class="comparison-stat-title">STEPS TO TERMINATION</div>
                <div class="comparison-stat-values">
                  <span class="pilot-val-primary" id="comp-steps-p">1,000</span>
                  <span style="color: var(--text-muted); font-size: 0.8rem;">vs</span>
                  <span class="pilot-val-comparison" id="comp-steps-c">248</span>
                </div>
              </div>

              <div class="comparison-stat-card">
                <div class="comparison-stat-title">FINAL EPISODE RETURN</div>
                <div class="comparison-stat-values">
                  <span class="pilot-val-primary" id="comp-return-p">+93.9</span>
                  <span style="color: var(--text-muted); font-size: 0.8rem;">vs</span>
                  <span class="pilot-val-comparison" id="comp-return-c">+248.5</span>
                </div>
              </div>

              <div class="comparison-stat-card">
                <div class="comparison-stat-title">MAIN ENGINE FIRINGS</div>
                <div class="comparison-stat-values">
                  <span class="pilot-val-primary" id="comp-fuel-p">241</span>
                  <span style="color: var(--text-muted); font-size: 0.8rem;">vs</span>
                  <span class="pilot-val-comparison" id="comp-fuel-c">87</span>
                </div>
              </div>

              <div class="comparison-stat-card">
                <div class="comparison-stat-title">TERMINAL OUTCOME</div>
                <div class="comparison-stat-values">
                  <span class="pilot-val-primary" id="comp-outcome-p" style="font-size: 0.85rem;">TIME LIMIT</span>
                  <span style="color: var(--text-muted); font-size: 0.8rem;">vs</span>
                  <span class="pilot-val-comparison" id="comp-outcome-c" style="font-size: 0.85rem;">SUCCESS</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Experiment-Specific Storytelling & Case Studies -->
        <section aria-labelledby="stories-heading">
          ${renderHeader(
            "Guided Observations",
            "Notable Policy Flights & Diagnostic Insights",
            "Four representative flight trajectories illustrating the behavioral divergences caused by reward shaping."
          )}

          <div class="policy-grid" style="margin-top: 20px;">
            <div class="card">
              <div class="card-eyebrow" style="color: var(--cyan);">Standard Baseline</div>
              <h3>Baseline Reference Flight</h3>
              <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 12px;">
                Demonstrates the textbook PPO landing sequence on seed 10042. Controlled descent, timely main-engine flare near the surface, and soft simultaneous dual-leg touchdown with zero loitering.
              </p>
              <button type="button" class="button ghost" data-load-flight="baseline:10042" style="font-size: 0.78rem; padding: 6px 12px;">Load Baseline Seed 10042 →</button>
            </div>

            <div class="card">
              <div class="card-eyebrow" style="color: var(--green);">Potential-Based Shaping</div>
              <h3>C1 Steep Direct Descent</h3>
              <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 12px;">
                C1 incorporates potential-based velocity-distance shaping. On seed 10005, the agent descends aggressively toward pad center, maintains upright attitude, and touches down in just 180–220 steps.
              </p>
              <button type="button" class="button ghost" data-load-flight="c1:10005" style="font-size: 0.78rem; padding: 6px 12px;">Load C1 Seed 10005 →</button>
            </div>

            <div class="card">
              <div class="card-eyebrow" style="color: var(--orange);">Loitering Penalty Study</div>
              <h3>D1 Extended Flight Profile</h3>
              <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 12px;">
                On seed 10002, D1 shows prolonged descent maneuvering with frequent lateral RCS firings before committing to touchdown, illustrating sensitivity to step penalties.
              </p>
              <button type="button" class="button ghost" data-load-flight="d1:10002" style="font-size: 0.78rem; padding: 6px 12px;">Load D1 Seed 10002 →</button>
            </div>

            <div class="card" style="border-color: rgba(245, 158, 11, 0.4); background: linear-gradient(180deg, rgba(245, 158, 11, 0.05) 0%, var(--bg-surface) 100%);">
              <div class="card-eyebrow" style="color: #f59e0b;">Reward Shaping Pathology</div>
              <h3>D2 Seed 10000 Anomaly Case Study</h3>
              <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; margin-bottom: 12px;">
                Audit of 1,000 steps: <strong>789 steps in single-leg contact</strong>, <strong>211 zero-leg steps</strong>, and <strong>0 two-leg steps</strong>. The agent learned to touch one foot to the ground and hover near pad center to accumulate the hover reward indefinitely without landing.
              </p>
              <button type="button" class="button primary" data-load-flight="d2:10000" style="font-size: 0.78rem; padding: 6px 12px;">Inspect D2 Case Study (Seed 10000) →</button>
            </div>
          </div>
        </section>

        <!-- Flight History & Experiment Browser -->
        <section class="browser-section" aria-labelledby="browser-heading">
          <div class="telemetry-header">
            <div class="telemetry-header-title">
              <span class="eyebrow">Evaluation Archive</span>
              <h3 id="browser-heading">Flight History & Evaluation Browser</h3>
              <p>Search and audit all 400 recorded evaluation episodes across seeds 10000–10099 for all 4 PPO policies.</p>
            </div>
          </div>

          <!-- Browser Filters -->
          <div class="browser-filters-bar">
            <input type="text" id="browser-search-input" class="browser-search-input" placeholder="Search by seed (e.g. 10000) or policy..." aria-label="Search flight records" />

            <select id="browser-filter-policy" class="browser-filter-select" aria-label="Filter by policy">
              <option value="all">All Policies (400)</option>
              <option value="baseline">Baseline (100)</option>
              <option value="c1">C1 (100)</option>
              <option value="d1">D1 (100)</option>
              <option value="d2">D2 (100)</option>
            </select>

            <select id="browser-filter-outcome" class="browser-filter-select" aria-label="Filter by outcome">
              <option value="all">All Outcomes</option>
              <option value="landing_candidate">Successful Landing Candidate</option>
              <option value="time_limit_truncated">Time Limit Truncated</option>
              <option value="crash_or_out_of_bounds">Crash / Out of Bounds</option>
            </select>

            <label class="toggle-checkbox" style="display: inline-flex; align-items: center; gap: 8px; cursor: pointer; padding: 6px 12px; background: var(--bg-surface-elevated); border-radius: var(--radius-md); border: 1px solid var(--border-subtle);">
              <input type="checkbox" id="browser-filter-replay" />
              <span style="font-size: 0.82rem; font-weight: 500;">Recorded Replay Only</span>
            </label>
          </div>

          <!-- Table Container -->
          <div class="table-container">
            <table class="data-table" id="flight-browser-table">
              <thead>
                <tr>
                  <th>Policy</th>
                  <th>Seed</th>
                  <th>Outcome</th>
                  <th class="num">Return</th>
                  <th class="num">Steps</th>
                  <th>Terminal Contacts</th>
                  <th style="text-align: center;">Replay</th>
                </tr>
              </thead>
              <tbody id="browser-table-body">
                <!-- Dynamically populated -->
              </tbody>
            </table>
          </div>

          <!-- Pagination Bar -->
          <div class="browser-pagination">
            <div id="browser-page-info">Showing 1–15 of 400 episodes</div>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn-ctrl" id="browser-prev-btn" style="width: auto; padding: 4px 12px; font-size: 0.8rem;" disabled>← Previous</button>
              <button type="button" class="btn-ctrl" id="browser-next-btn" style="width: auto; padding: 4px 12px; font-size: 0.8rem;">Next →</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}

/**
 * Experiment Explorer Page
 */
function renderExperiments() {
  return `
    <div class="page" id="view-experiments">
      ${renderHeader(
        "Experiment Explorer",
        "Comparative Policy Analysis",
        "Inspect reward designs, toggle evaluation metrics, and examine error bars across the four PPO policies."
      )}

      <!-- Controls Panel -->
      <div class="panel controls-bar" role="toolbar" aria-label="Explorer chart filters">
        <div class="controls-group">
          <span class="control-label">Policies:</span>
          <div class="button-toggle-group">
            ${policies
              .map(
                (p) => `
              <label class="toggle-checkbox ${state.selectedPolicies.includes(p.id) ? "checked" : ""}" style="--policy-color: ${p.color}">
                <input type="checkbox" data-policy="${p.id}" ${state.selectedPolicies.includes(p.id) ? "checked" : ""} />
                <span class="toggle-indicator"></span>
                <span>${p.short}</span>
              </label>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="controls-group">
          <span class="control-label">Metric:</span>
          <div class="radio-pill-group">
            <label class="radio-pill ${state.metric === "mean" ? "active" : ""}">
              <input type="radio" name="explorer-metric" value="mean" ${state.metric === "mean" ? "checked" : ""} />
              <span>Mean Return</span>
            </label>
            <label class="radio-pill ${state.metric === "median" ? "active" : ""}">
              <input type="radio" name="explorer-metric" value="median" ${state.metric === "median" ? "checked" : ""} />
              <span>Median Return</span>
            </label>
          </div>
        </div>

        <div class="controls-group">
          <label class="toggle-checkbox ${state.showStd ? "checked" : ""}">
            <input type="checkbox" id="toggle-std" ${state.showStd ? "checked" : ""} />
            <span class="toggle-indicator"></span>
            <span>Show Std. Dev (± SD)</span>
          </label>
        </div>

        <div class="controls-group reset-group">
          <button type="button" class="button small ghost" id="reset-explorer-btn">Reset All</button>
        </div>
      </div>

      <!-- Main Comparison Grid -->
      <div class="two-col" style="margin-top: 24px;">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 id="explorer-chart-title">${state.metric === "mean" ? "Mean" : "Median"} Evaluation Return Comparison</h3>
              <p class="panel-subtitle">Evaluated on identical deterministic reset seeds 10000–10099</p>
            </div>
            <span class="badge badge-neutral" id="selected-count-badge">${state.selectedPolicies.length} of 4 policies</span>
          </div>

          <div id="dynamic-comparison-chart">
            <!-- Rendered by updateExplorerChart() -->
          </div>
        </div>

        <div class="panel">
          <h3>Evaluation Protocol & Boundaries</h3>
          <p class="panel-subtitle">Ensuring fair across-policy comparisons.</p>
          <div class="protocol-grid">
            <div class="protocol-item">
              <span class="item-label">Environment</span>
              <strong>Gymnasium LunarLander-v3</strong>
            </div>
            <div class="protocol-item">
              <span class="item-label">Evaluation Reward</span>
              <strong>Original Env (no shaping wrapper)</strong>
            </div>
            <div class="protocol-item">
              <span class="item-label">Action Selection</span>
              <strong>Deterministic (ArgMax Mode)</strong>
            </div>
            <div class="protocol-item">
              <span class="item-label">Reset Seeds</span>
              <strong>10000–10099 (100 episodes)</strong>
            </div>
            <div class="protocol-item">
              <span class="item-label">Training Budget</span>
              <strong>1,000,000 timesteps per policy</strong>
            </div>
            <div class="protocol-item">
              <span class="item-label">Recorded Training Seed</span>
              <strong>Seed 42 (Single seed recorded)</strong>
            </div>
          </div>

          <div class="callout warning" style="margin-top: 20px;">
            <div class="callout-header">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <strong>Historical Source Boundary</strong>
            </div>
            <p>
              The exact historical C1 wrapper and training code were not recovered during the recorded audit. Do not present an inferred implementation as independently verified historical source code.
            </p>
          </div>
        </div>
      </div>

      <!-- Policy Cards Grid -->
      <div class="section-subhead" style="margin-top: 40px;">
        <h3>Detailed Experiment Profiles</h3>
        <p>Click any card to inspect reward design specifics, wrapper implementation notes, and exact metrics.</p>
      </div>

      <div class="experiment-cards-grid" id="experiment-cards-container">
        ${policies.map((p) => renderExperimentCard(p)).join("")}
      </div>

      <!-- Policy Detail Modal / Drawer -->
      <div id="policy-detail-modal" class="modal-backdrop" hidden>
        <div class="modal-dialog" role="dialog" aria-labelledby="modal-policy-title" aria-modal="true">
          <div class="modal-header">
            <div>
              <span class="eyebrow" id="modal-policy-eyebrow">Experiment Audit</span>
              <h3 id="modal-policy-title">Policy Details</h3>
            </div>
            <button type="button" class="modal-close-btn" id="modal-close-btn" aria-label="Close dialog">&times;</button>
          </div>
          <div class="modal-body" id="modal-policy-body">
            <!-- Injected via JavaScript -->
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Renders an individual policy summary card.
 */
function renderExperimentCard(policy) {
  const isSelected = state.selectedPolicies.includes(policy.id);

  return `
    <article class="experiment-card ${isSelected ? "" : "is-dimmed"}" data-card-id="${policy.id}" style="--card-accent: ${policy.color}">
      <div class="card-header">
        <div class="policy-header-badge">
          <span class="policy-code">${policy.short}</span>
          <span class="badge ${policy.id === "c1" ? "badge-success" : policy.id === "d1" ? "badge-warning" : "badge-info"}">${policy.badge}</span>
        </div>
        <span class="architecture-tag">PPO · MLP [64,64]</span>
      </div>

      <h3 class="card-title">${policy.name}</h3>
      <p class="card-description">${policy.description}</p>

      <div class="card-metrics-grid">
        <div class="card-metric">
          <span class="metric-key">Mean Return</span>
          <strong class="metric-val">${formatNum(policy.mean, 2)}</strong>
        </div>
        <div class="card-metric">
          <span class="metric-key">Median Return</span>
          <strong class="metric-val">${formatNum(policy.median, 2)}</strong>
        </div>
        <div class="card-metric">
          <span class="metric-key">Std. Deviation</span>
          <strong class="metric-val">${formatNum(policy.std, 2)}</strong>
        </div>
        <div class="card-metric">
          <span class="metric-key">Episodes ≥ 200</span>
          <strong class="metric-val highlight">${policy.above200}%</strong>
        </div>
      </div>

      <div class="card-footer">
        <div class="card-metadata">
          <span>Train Seed: <strong>${policy.trainSeed}</strong></span>
          <span>Budget: <strong>1.0M</strong></span>
        </div>
        <button type="button" class="small-btn inspect-btn" data-inspect-id="${policy.id}">
          <span>Inspect Details</span>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 12L10 8L6 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
      </div>
    </article>
  `;
}

/**
 * Statistical Analysis Page
 */
function renderAnalysis() {
  return `
    <div class="page" id="view-analysis">
      ${renderHeader(
        "Statistical Analysis",
        "Paired Evaluation & Bootstrap Intervals",
        "Evaluating policies on identical reset seeds eliminates environment difficulty variance, yielding precise paired comparisons versus baseline."
      )}

      <!-- Paired Results & Forest Plot -->
      <div class="two-col">
        <div class="panel">
          <h3>Paired Evaluation Summary</h3>
          <p class="panel-subtitle">Differences calculated as [Candidate Return] − [Baseline Return] on the same reset seed.</p>
          <div class="table-scroll-container">
            <table class="data-table" aria-label="Paired evaluation statistical differences">
              <thead>
                <tr>
                  <th scope="col">Comparison</th>
                  <th scope="col">Mean Δ</th>
                  <th scope="col">Median Δ</th>
                  <th scope="col">Model Wins</th>
                  <th scope="col">Base Wins</th>
                  <th scope="col">Bootstrap 95% CI</th>
                </tr>
              </thead>
              <tbody>
                ${pairedResults
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${r.label}</strong></td>
                    <td class="num ${r.mean > 0 ? "positive-val" : "negative-val"}">
                      ${r.mean > 0 ? "+" : ""}${formatNum(r.mean, 2)}
                    </td>
                    <td class="num ${r.median > 0 ? "positive-val" : "negative-val"}">
                      ${r.median > 0 ? "+" : ""}${formatNum(r.median, 2)}
                    </td>
                    <td class="num ${r.modelWins >= 50 ? "positive-val" : "muted-num"}">${r.modelWins}%</td>
                    <td class="num ${r.baselineWins > 50 ? "negative-val" : "muted-num"}">${r.baselineWins}%</td>
                    <td class="num mono-num">${r.ciFormatted}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          <div class="footnote">
            Confidence intervals computed using 10,000 bootstrap resamples across the 100 deterministic evaluation seeds (10000–10099).
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h3>Per-Seed Win Rates</h3>
              <p class="panel-subtitle">Percentage of common seeds where candidate scored higher than baseline.</p>
            </div>
          </div>
          ${createPolicyBarChart(
            pairedResults.map((r) => {
              const p = getPolicy(r.id);
              return {
                id: r.id,
                label: r.label,
                value: r.modelWins,
                color: r.modelWins >= 50 ? p?.color || "var(--cyan)" : "var(--orange)"
              };
            }),
            { metricLabel: "Win Rate vs Baseline", unit: "%", forcedMax: 100 }
          )}
        </div>
      </div>

      <!-- Forest Plot Panel -->
      <div class="panel" style="margin-top: 24px;">
        <div class="panel-header">
          <div>
            <h3>Bootstrap 95% Confidence Intervals for Paired Return Difference</h3>
            <p class="panel-subtitle">
              Quantifies uncertainty in the mean paired difference across the 100 evaluation seeds. Whiskers show 95% bootstrap intervals; circles represent point estimates.
            </p>
          </div>
          <span class="badge badge-neutral">10,000 Resamples</span>
        </div>
        ${createForestPlot(pairedResults)}
      </div>

      <!-- Critical Limitation Callout -->
      <div class="callout critical" style="margin-top: 24px;">
        <div class="callout-header">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <strong>Critical Statistical Limitation & Epistemic Scope</strong>
        </div>
        <p>
          <strong>Each policy was trained using one recorded training seed (42). The evaluation confidence intervals do not quantify variation across independently trained models.</strong>
        </p>
        <p style="margin-top: 8px;">
          Do not describe the experiment as replicated across independent training runs. The statistical inference here quantifies sample uncertainty across <em>evaluation environments</em> given these specific policy weights; it cannot prove causal optimality of the reward formulation across model re-initializations.
        </p>
      </div>

      <!-- Methodology Explanation -->
      <div class="panel" style="margin-top: 24px;">
        <h3>Understanding the Paired Bootstrap Procedure</h3>
        <p class="panel-subtitle">Why paired testing is critical for reinforcement learning evaluation.</p>
        <div class="prose-columns">
          <p>
            In procedural physics environments such as <code>LunarLander-v3</code>, initial terrain generation, wind turbulence, and starting offsets introduce significant variance between episodes. Comparing un-paired random seeds dilutes real algorithmic improvements in environmental noise.
          </p>
          <p>
            By evaluating all four checkpoints on the identical deterministic seed array (10000–10099), we construct matched pairs: \( \Delta_i = R_i^{(\text{candidate})} - R_i^{(\text{baseline})} \). Applying the non-parametric percentile bootstrap yields robust 95% confidence intervals without assuming normal return distributions.
          </p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Trajectory and Behavior Analysis Page
 */
function renderBehavior() {
  const policiesList = policies.map((p) => ({ id: p.id, short: p.short, color: p.color }));

  return `
    <div class="page" id="view-behavior">
      ${renderHeader(
        "Trajectory & Behavior Analysis",
        "Kinematic Diagnostics & Heuristic Caveats",
        "Examining episode durations, low-speed hovering criteria, and historical contact heuristic limitations."
      )}

      <!-- Diagnostic Caveat Banner -->
      <div class="callout warning">
        <div class="callout-header">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <strong>Critical Diagnostic Caveat: Historical Contact Heuristic</strong>
        </div>
        <p>
          The historical “airborne” proxy defined a state as airborne whenever <strong>both legs were not simultaneously in contact</strong>. Consequently, a state with one leg touching the ground could still be counted as airborne.
        </p>
        <p style="margin-top: 8px;">
          This metric is labeled strictly as <strong>Airborne-hover proxy (historical contact heuristic)</strong>. It is a diagnostic proxy, not a verified physical airborne measurement, and does not by itself establish intentional reward hacking.
        </p>
      </div>

      <!-- Trajectory Diagnostics Table & Chart -->
      <div class="two-col" style="margin-top: 24px;">
        <div class="panel">
          <h3>Recorded Trajectory Diagnostics</h3>
          <p class="panel-subtitle">Descriptive trajectory features recorded across the 100 evaluation episodes.</p>
          <div class="table-scroll-container">
            <table class="data-table" aria-label="Trajectory behavior metrics">
              <thead>
                <tr>
                  <th scope="col">Diagnostic Metric</th>
                  <th scope="col">Unit</th>
                  <th scope="col">Baseline</th>
                  <th scope="col">C1</th>
                  <th scope="col">D1</th>
                  <th scope="col">D2</th>
                </tr>
              </thead>
              <tbody>
                ${trajectoryMetrics
                  .map(
                    (m) => `
                  <tr class="${m.isDiagnosticProxy ? "heuristic-row" : ""}">
                    <td>
                      <strong>${m.label}</strong>
                      <span class="table-subtext">${m.description}</span>
                    </td>
                    <td class="mono-num muted-num">${m.unit}</td>
                    <td class="num">${formatNum(m.values.baseline, m.unit === "%" ? 2 : 1)}</td>
                    <td class="num highlight-c1">${formatNum(m.values.c1, m.unit === "%" ? 2 : 1)}</td>
                    <td class="num highlight-d1">${formatNum(m.values.d1, m.unit === "%" ? 2 : 1)}</td>
                    <td class="num highlight-d2">${formatNum(m.values.d2, m.unit === "%" ? 2 : 1)}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <h3>Comparative Diagnostics Chart</h3>
          <p class="panel-subtitle">Normalized visual comparison across core trajectory dimensions.</p>
          ${createTrajectoryComparisonChart(policiesList, [
            trajectoryMetrics[0], // Episode length
            trajectoryMetrics[1], // Hover conditions %
            trajectoryMetrics[2], // Airborne proxy %
            trajectoryMetrics[5]  // Time-limit episodes
          ])}
        </div>
      </div>

      <!-- Case Study Panel -->
      <div class="panel case-study-panel" style="margin-top: 24px;">
        <div class="case-study-header">
          <div>
            <span class="eyebrow">Detailed Episode Audit</span>
            <h3>Case Study: D2 Policy · Evaluation Seed 10000</h3>
          </div>
          <span class="badge badge-warning">Time-Limit Truncation</span>
        </div>

        <p class="case-study-lede">
          <strong>Interpretation:</strong> ${caseStudy.interpretation}
        </p>

        <div class="case-metrics-grid">
          <div class="case-metric-box">
            <span class="box-key">Episode Length</span>
            <strong class="box-val">${caseStudy.episodeLength} steps</strong>
            <span class="box-sub">Max environment limit</span>
          </div>
          <div class="case-metric-box">
            <span class="box-key">Original Return</span>
            <strong class="box-val">${formatNum(caseStudy.originalReturn, 3)}</strong>
            <span class="box-sub">Environment score</span>
          </div>
          <div class="case-metric-box highlight-box">
            <span class="box-key">One-Leg Contact</span>
            <strong class="box-val">${caseStudy.oneLegSteps} steps</strong>
            <span class="box-sub">78.9% of total episode</span>
          </div>
          <div class="case-metric-box">
            <span class="box-key">Zero-Leg Contact</span>
            <strong class="box-val">${caseStudy.zeroLegSteps} steps</strong>
            <span class="box-sub">21.1% of total episode</span>
          </div>
          <div class="case-metric-box">
            <span class="box-key">Two-Leg Contact</span>
            <strong class="box-val">${caseStudy.twoLegSteps} steps</strong>
            <span class="box-sub">Never fully landed</span>
          </div>
          <div class="case-metric-box highlight-box">
            <span class="box-key">Low-Motion One-Leg</span>
            <strong class="box-val">${caseStudy.lowMotionOneLegSteps} steps</strong>
            <span class="box-sub">74.9% qualified for bonus</span>
          </div>
        </div>

        <div class="step-composition">
          <span class="composition-label">Episode Step Breakdown:</span>
          <div class="composition-bar" aria-label="Step composition bar: 78.9% one-leg contact, 21.1% zero-leg contact, 0% two-leg contact">
            <div class="segment segment-one" style="width: 78.9%;" title="One-Leg Contact (789 steps · 78.9%)">One-Leg: 789 steps (78.9%)</div>
            <div class="segment segment-zero" style="width: 21.1%;" title="Zero-Leg Contact (211 steps · 21.1%)">Zero-Leg: 211 steps (21.1%)</div>
          </div>
        </div>

        <div class="callout neutral" style="margin-top: 18px;">
          <strong>Final State:</strong> ${caseStudy.finalState}
        </div>
      </div>

      <!-- One-Leg Contact Threshold Across All 100 Episodes -->
      <div class="two-col" style="margin-top: 24px;">
        <div class="panel">
          <h3>Prolonged Single-Leg Contact Prevalence</h3>
          <p class="panel-subtitle">Count of evaluation episodes with one-leg contact for at least 50% of total duration (out of 100 seeds).</p>
          <div class="table-scroll-container">
            <table class="data-table" aria-label="One leg contact threshold episodes">
              <thead>
                <tr>
                  <th scope="col">Policy</th>
                  <th scope="col">Episodes (≥ 50% One-Leg Contact)</th>
                  <th scope="col">Percentage</th>
                </tr>
              </thead>
              <tbody>
                ${oneLegThreshold
                  .map(
                    (item) => `
                  <tr>
                    <td>
                      <div class="policy-pill">
                        <span class="color-dot" style="background:${item.color}"></span>
                        <strong>${item.label}</strong>
                      </div>
                    </td>
                    <td class="num"><strong>${item.episodes}</strong></td>
                    <td class="num muted-num">${item.episodes}%</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          <div class="footnote">
            <strong>Diagnostic Boundary:</strong> This criterion is a descriptive diagnostic threshold, not a validated failure classifier.
          </div>
        </div>

        <div class="panel">
          <h3>One-Leg Threshold Visualization</h3>
          <p class="panel-subtitle">Out of 100 deterministic test episodes.</p>
          ${createPolicyBarChart(
            oneLegThreshold.map((t) => ({
              id: t.policyId,
              label: t.label,
              value: t.episodes,
              color: t.color
            })),
            { metricLabel: "Episodes with ≥50% One-Leg Contact", unit: "episodes", forcedMax: 5 }
          )}
        </div>
      </div>
    </div>
  `;
}

/**
 * Methodology and Reproducibility Page
 */
function renderMethodology() {
  return `
    <div class="page" id="view-methodology">
      ${renderHeader(
        "Methodology & Reproducibility",
        "Experimental Protocol & Known Archival Boundaries",
        "A complete accounting of verified experimental parameters, data provenance, recorded limitations, and future research priorities."
      )}

      <!-- Methodology Specs Grid -->
      <div class="panel">
        <h3>Verified Benchmark Configuration</h3>
        <p class="panel-subtitle">Canonical experiment settings recorded during project execution.</p>
        <div class="specs-grid">
          <div class="spec-card">
            <span class="spec-label">Environment</span>
            <strong>Gymnasium LunarLander-v3</strong>
            <p>Box2D physics simulation with discrete thruster actions.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">RL Algorithm</span>
            <strong>PPO (Proximal Policy Optimization)</strong>
            <p>On-policy policy gradient with clipped objective.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Network Architecture</span>
            <strong>MLP Policy [64, 64]</strong>
            <p>Recorded for baseline experiment (two 64-unit hidden layers).</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Training Budget</span>
            <strong>≈ 1,000,000 Timesteps</strong>
            <p>Approximately 1M environment steps per policy checkpoint.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Recorded Training Seed</span>
            <strong>Seed 42</strong>
            <p>Single recorded seed for all four evaluated policy models.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Evaluation Seeds</span>
            <strong>Seeds 10000–10099 (100 Episodes)</strong>
            <p>Shared deterministic evaluation seed sequence.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Evaluation Actions</span>
            <strong>Deterministic (ArgMax Mode)</strong>
            <p>Stochastic exploration disabled during evaluation rollouts.</p>
          </div>
          <div class="spec-card">
            <span class="spec-label">Evaluation Reward</span>
            <strong>Original LunarLander Reward</strong>
            <p>Computed without reward-shaping wrappers for unbiased benchmarking.</p>
          </div>
        </div>
      </div>

      <!-- Historical Boundaries & Limitations -->
      <div class="panel" style="margin-top: 24px;">
        <div class="panel-header">
          <div>
            <h3>Reproducibility Boundaries & Limitations</h3>
            <p class="panel-subtitle">Documented findings from the recorded audit of the RocketMind artifacts.</p>
          </div>
          <span class="badge badge-warning">Audit Record</span>
        </div>

        <ul class="limitations-list" role="list">
          ${limitations
            .map(
              (limitation, idx) => `
            <li class="limitation-item">
              <span class="limitation-number">0${idx + 1}</span>
              <div class="limitation-content">
                <strong>${limitation}</strong>
              </div>
            </li>
          `
            )
            .join("")}
        </ul>
      </div>

      <!-- Future Work Roadmap -->
      <div class="two-col" style="margin-top: 24px;">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3>Future Work & Recommendations</h3>
              <p class="panel-subtitle">Actionable priorities for rigorous follow-up RL research.</p>
            </div>
            <span class="badge badge-info">Roadmap</span>
          </div>
          <ul class="future-work-list" role="list">
            ${futureWork
              .map(
                (item, idx) => `
              <li class="future-item">
                <span class="future-check" aria-hidden="true">→</span>
                <span>${item}</span>
              </li>
            `
              )
              .join("")}
          </ul>
        </div>

        <div class="panel">
          <h3>Data Provenance & Archival Integrity</h3>
          <p class="panel-subtitle">Safeguards and source-of-truth guidelines.</p>
          <div class="prose">
            <p>
              This web application renders verified summary values supplied for the canonical RocketMind audit. In accordance with strict software engineering and security guidelines:
            </p>
            <ul>
              <li>Model binary files (<code>.zip</code>) are never copied, hosted, or exposed over HTTP.</li>
              <li>Missing historical training wrappers are explicitly acknowledged rather than silently synthesized.</li>
              <li>Heuristics and diagnostic proxies are clearly distinguished from ground-truth physical confirmations.</li>
              <li>All dataset records are validated at runtime for numerical integrity and bounds.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Updates the explorer chart dynamically based on current user controls.
 */
function updateExplorerChart() {
  const container = document.querySelector("#dynamic-comparison-chart");
  const title = document.querySelector("#explorer-chart-title");
  const countBadge = document.querySelector("#selected-count-badge");
  if (!container) return;

  if (title) {
    title.textContent = `${state.metric === "mean" ? "Mean" : "Median"} Evaluation Return Comparison`;
  }

  if (countBadge) {
    countBadge.textContent = `${state.selectedPolicies.length} of 4 policies`;
  }

  const selectedItems = policies
    .filter((p) => state.selectedPolicies.includes(p.id))
    .map((p) => ({
      id: p.id,
      label: p.short,
      value: p[state.metric],
      std: p.std,
      color: p.color
    }));

  container.innerHTML = createPolicyBarChart(selectedItems, {
    metricLabel: state.metric === "mean" ? "Mean Return" : "Median Return",
    unit: "pts",
    showStd: state.showStd,
    forcedMax: 280
  });

  // Update card visibility / dimming
  document.querySelectorAll(".experiment-card").forEach((card) => {
    const cardId = card.getAttribute("data-card-id");
    const isSelected = state.selectedPolicies.includes(cardId);
    card.classList.toggle("is-dimmed", !isSelected);
  });
}

/**
 * Opens the Policy Detail Modal.
 */
function openPolicyDetailModal(policyId) {
  const policy = getPolicy(policyId);
  const modal = document.querySelector("#policy-detail-modal");
  const title = document.querySelector("#modal-policy-title");
  const eyebrow = document.querySelector("#modal-policy-eyebrow");
  const body = document.querySelector("#modal-policy-body");

  if (!policy || !modal || !title || !body) return;

  eyebrow.textContent = `Experiment Audit · ${policy.short}`;
  title.textContent = policy.name;

  body.innerHTML = `
    <div class="modal-section">
      <h4>Reward Design Formulation</h4>
      <p class="modal-prose">${policy.description}</p>
    </div>

    <div class="modal-section">
      <h4>Wrapper Implementation & Historical Audit Notes</h4>
      <div class="callout neutral">
        ${policy.wrapperNotes}
      </div>
    </div>

    <div class="modal-section">
      <h4>Evaluation Performance Breakdown (100 Seeds)</h4>
      <div class="detail-stats-grid">
        <div class="stat-pill">
          <span>Mean Return</span>
          <strong>${formatNum(policy.mean, 4)}</strong>
        </div>
        <div class="stat-pill">
          <span>Median Return</span>
          <strong>${formatNum(policy.median, 4)}</strong>
        </div>
        <div class="stat-pill">
          <span>Standard Deviation</span>
          <strong>${formatNum(policy.std, 4)}</strong>
        </div>
        <div class="stat-pill highlight-pill">
          <span>Landing Candidates (≥ 200)</span>
          <strong>${policy.above200}%</strong>
        </div>
        <div class="stat-pill">
          <span>Training Timesteps</span>
          <strong>${policy.timesteps.toLocaleString()}</strong>
        </div>
        <div class="stat-pill">
          <span>Training Seed</span>
          <strong>${policy.trainSeed}</strong>
        </div>
      </div>
    </div>
  `;

  modal.hidden = false;
  document.body.classList.add("modal-open");
}

/**
 * Closes the Policy Detail Modal.
 */
function closePolicyDetailModal() {
  const modal = document.querySelector("#policy-detail-modal");
  if (modal) {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
  }
}

/**
 * Event binding and interaction handling.
 */
function bindEvents() {
  const currentRoute = location.hash.slice(1) || "overview";

  // Navigation Links
  document.querySelectorAll("[data-route]").forEach((link) => {
    const isActive = link.getAttribute("data-route") === currentRoute;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  // Mobile Menu Drawer
  const menuBtn = document.querySelector(".menu-button");
  const mainNav = document.querySelector(".main-nav");
  menuBtn?.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Close mobile nav when clicking a link
  document.querySelectorAll(".main-nav a").forEach((a) => {
    a.addEventListener("click", () => {
      mainNav?.classList.remove("open");
      menuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // Theme Toggle Button
  const themeToggle = document.querySelector("#theme-toggle");
  themeToggle?.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const nextTheme = isLight ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("rocketmind-theme", nextTheme);
    updateThemeToggleLabel();
  });

  // Explorer Controls
  if (currentRoute === "experiments") {
    // Policy Checkboxes
    document.querySelectorAll("[data-policy]").forEach((checkbox) => {
      checkbox.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-policy");
        if (e.target.checked) {
          if (!state.selectedPolicies.includes(id)) {
            state.selectedPolicies.push(id);
          }
        } else {
          state.selectedPolicies = state.selectedPolicies.filter((pId) => pId !== id);
        }
        e.target.closest(".toggle-checkbox")?.classList.toggle("checked", e.target.checked);
        updateExplorerChart();
      });
    });

    // Metric Radios
    document.querySelectorAll("input[name='explorer-metric']").forEach((radio) => {
      radio.addEventListener("change", (e) => {
        state.metric = e.target.value;
        document.querySelectorAll(".radio-pill").forEach((pill) => {
          pill.classList.toggle("active", pill.querySelector("input").checked);
        });
        updateExplorerChart();
      });
    });

    // Show Std Checkbox
    const stdCheckbox = document.querySelector("#toggle-std");
    stdCheckbox?.addEventListener("change", (e) => {
      state.showStd = e.target.checked;
      stdCheckbox.closest(".toggle-checkbox")?.classList.toggle("checked", e.target.checked);
      updateExplorerChart();
    });

    // Reset Button
    const resetBtn = document.querySelector("#reset-explorer-btn");
    resetBtn?.addEventListener("click", () => {
      state.selectedPolicies = ["baseline", "c1", "d1", "d2"];
      state.metric = "mean";
      state.showStd = false;

      // Re-render experiments view to reset all UI elements
      renderView();
    });

    // Inspect Details Buttons
    document.querySelectorAll(".inspect-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-inspect-id");
        openPolicyDetailModal(id);
      });
    });

    // Modal Close
    document.querySelector("#modal-close-btn")?.addEventListener("click", closePolicyDetailModal);
    document.querySelector("#policy-detail-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "policy-detail-modal") {
        closePolicyDetailModal();
      }
    });

    // Initial chart draw
    updateExplorerChart();
  }

  // Flight Replay Controls
  if (currentRoute === "replay") {
    initReplayEvents();
  }
}

/**
 * Initializes interactive flight replay simulation and experiment browser.
 */
function initReplayEvents() {
  const canvas = document.querySelector("#simulation-canvas");
  if (!canvas) return;

  let cumulativeReturns = [];

  // 1. Initialize Canvas Simulation Engine
  simulationInstance = new LanderSimulation(canvas, {
    baseFps: 50,
    primaryColor: "#38bdf8",
    comparisonColor: "#a78bfa",
    onStepChange: (idx, pStep, cStep) => {
      updateTelemetryUI(idx, pStep, cStep);
    },
    onPlaybackEnd: () => {
      setPlayButtonState(false);
      updateOutcomeBadge(true);
    }
  });

  // Helper to toggle play button icon
  function setPlayButtonState(isPlaying) {
    const playIcon = document.querySelector("#sim-play-icon");
    if (!playIcon) return;
    if (isPlaying) {
      playIcon.innerHTML = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;
    } else {
      playIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3"/>`;
    }
  }

  // Helper to update outcome status badge
  function updateOutcomeBadge(isEnd = false) {
    const badge = document.querySelector("#sim-outcome-badge");
    if (!badge) return;

    if (!isEnd) {
      badge.className = "sim-status-badge in-flight";
      badge.innerHTML = `<span class="pulse-indicator" aria-hidden="true" style="width: 6px; height: 6px;"></span> IN FLIGHT`;
      return;
    }

    const trajectory = simulationInstance?.primaryTrajectory;
    if (!trajectory || !trajectory.steps.length) return;

    const lastStep = trajectory.steps[trajectory.steps.length - 1];
    const totalSteps = trajectory.steps.length;
    const finalReturn = trajectory.metadata?.final_return ?? 0;

    if (lastStep.truncated || totalSteps >= 1000) {
      badge.className = "sim-status-badge truncated";
      badge.textContent = `TIME LIMIT (${totalSteps} STEPS)`;
    } else if (lastStep.reward >= 100 || finalReturn >= 200) {
      badge.className = "sim-status-badge success";
      badge.textContent = `SUCCESSFUL LANDING CANDIDATE`;
    } else {
      badge.className = "sim-status-badge crash";
      badge.textContent = `CRASH / OUT OF BOUNDS`;
    }
  }

  // Synchronized Telemetry Updates
  function updateTelemetryUI(idx, pStep, cStep) {
    const scrubber = document.querySelector("#sim-scrubber");
    if (scrubber && document.activeElement !== scrubber) {
      scrubber.value = String(idx);
    }

    const maxSteps = simulationInstance?.primaryTrajectory?.steps?.length || 1000;
    const stepCounter = document.querySelector("#sim-step-counter");
    if (stepCounter) {
      const timeSec = (idx / 50).toFixed(2);
      stepCounter.textContent = `Step ${idx} / ${maxSteps} (${timeSec}s)`;
    }

    const stepNum = document.querySelector("#telem-step-num");
    if (stepNum) stepNum.textContent = String(idx);

    if (!pStep) return;

    const elY = document.querySelector("#telem-y");
    const elX = document.querySelector("#telem-x");
    const elVy = document.querySelector("#telem-vy");
    const elVx = document.querySelector("#telem-vx");
    const elAngle = document.querySelector("#telem-angle");
    const elW = document.querySelector("#telem-w");
    const elLegL = document.querySelector("#telem-leg-l");
    const elLegR = document.querySelector("#telem-leg-r");
    const elReward = document.querySelector("#telem-reward");
    const elReturn = document.querySelector("#telem-return");
    const elActionName = document.querySelector("#telem-action-name");

    if (elY) elY.textContent = pStep.y.toFixed(3);
    if (elX) elX.textContent = (pStep.x >= 0 ? "+" : "") + pStep.x.toFixed(3);
    if (elVy) elVy.textContent = (pStep.vy >= 0 ? "+" : "") + pStep.vy.toFixed(3);
    if (elVx) elVx.textContent = (pStep.vx >= 0 ? "+" : "") + pStep.vx.toFixed(3);
    if (elAngle) elAngle.textContent = (pStep.angle >= 0 ? "+" : "") + pStep.angle.toFixed(3);
    if (elW) elW.textContent = (pStep.angular_velocity >= 0 ? "+" : "") + pStep.angular_velocity.toFixed(3);

    if (elLegL) {
      const isContact = pStep.left_leg_contact > 0.5;
      elLegL.textContent = isContact ? "TOUCHDOWN" : "FREE";
      elLegL.style.color = isContact ? "var(--green)" : "var(--text-muted)";
    }
    if (elLegR) {
      const isContact = pStep.right_leg_contact > 0.5;
      elLegR.textContent = isContact ? "TOUCHDOWN" : "FREE";
      elLegR.style.color = isContact ? "var(--green)" : "var(--text-muted)";
    }

    if (elReward) elReward.textContent = pStep.reward.toFixed(2);
    if (elReturn) {
      const cum = cumulativeReturns[idx] !== undefined ? cumulativeReturns[idx] : pStep.reward;
      elReturn.textContent = (cum >= 0 ? "+" : "") + cum.toFixed(2);
    }

    // Action Descriptions
    const actionNames = {
      0: "0: NOOP (Coasting)",
      1: "1: FIRE LEFT RCS (Push Right)",
      2: "2: FIRE MAIN ENGINE (Upward Thrust)",
      3: "3: FIRE RIGHT RCS (Push Left)"
    };
    if (elActionName) elActionName.textContent = actionNames[pStep.action] || `Action ${pStep.action}`;

    // Thruster indicators
    const nodeL = document.querySelector("#thruster-left");
    const nodeM = document.querySelector("#thruster-main");
    const nodeR = document.querySelector("#thruster-right");
    nodeL?.classList.toggle("firing", pStep.action === 1);
    nodeM?.classList.toggle("firing", pStep.action === 2);
    nodeR?.classList.toggle("firing", pStep.action === 3);

    if (idx >= maxSteps - 1) {
      updateOutcomeBadge(true);
    }
  }

  // Comparative metrics updater
  function updateComparisonMetrics(pData, cData) {
    const pLen = pData?.steps?.length || 0;
    const cLen = cData?.steps?.length || 0;
    const pReturn = pData?.metadata?.final_return ?? 0;
    const cReturn = cData?.metadata?.final_return ?? 0;
    const pFuel = pData?.steps?.filter((s) => s.action === 2).length || 0;
    const cFuel = cData?.steps?.filter((s) => s.action === 2).length || 0;

    const elStepsP = document.querySelector("#comp-steps-p");
    const elStepsC = document.querySelector("#comp-steps-c");
    const elReturnP = document.querySelector("#comp-return-p");
    const elReturnC = document.querySelector("#comp-return-c");
    const elFuelP = document.querySelector("#comp-fuel-p");
    const elFuelC = document.querySelector("#comp-fuel-c");
    const elOutcomeP = document.querySelector("#comp-outcome-p");
    const elOutcomeC = document.querySelector("#comp-outcome-c");

    if (elStepsP) elStepsP.textContent = `${pLen.toLocaleString()} steps`;
    if (elStepsC) elStepsC.textContent = `${cLen.toLocaleString()} steps`;
    if (elReturnP) elReturnP.textContent = (pReturn >= 0 ? "+" : "") + pReturn.toFixed(1);
    if (elReturnC) elReturnC.textContent = (cReturn >= 0 ? "+" : "") + cReturn.toFixed(1);
    if (elFuelP) elFuelP.textContent = `${pFuel} firings`;
    if (elFuelC) elFuelC.textContent = `${cFuel} firings`;

    const formatOutcome = (data) => {
      if (!data) return "N/A";
      if (data.metadata?.outcome === "landing_candidate" || data.metadata?.final_return >= 200) return "SUCCESS";
      if (data.metadata?.outcome === "time_limit_truncated" || data.steps?.length >= 1000) return "TIME LIMIT";
      return "CRASH / OOB";
    };

    if (elOutcomeP) elOutcomeP.textContent = formatOutcome(pData);
    if (elOutcomeC) elOutcomeC.textContent = formatOutcome(cData);
  }

  // Load active flight
  async function loadActiveFlight() {
    const policy = replayState.primaryPolicy;
    const seed = Number(replayState.primarySeed);

    const activeBadge = document.querySelector("#sim-active-flight-badge");
    const policyObj = getPolicy(policy);
    if (activeBadge) {
      activeBadge.textContent = `${policyObj?.name || policy.toUpperCase()} · Seed ${seed}`;
    }

    const compLabelP = document.querySelector("#comp-label-primary");
    if (compLabelP) compLabelP.textContent = policyObj?.name || policy.toUpperCase();

    const emptyOverlay = document.querySelector("#sim-empty-overlay");
    const emptyMsg = document.querySelector("#sim-empty-msg");

    const primaryData = await loadTrajectory(policy, seed);
    if (!primaryData) {
      if (emptyOverlay) emptyOverlay.style.display = "flex";
      if (emptyMsg) {
        emptyMsg.textContent = `Full per-step trajectory not archived for ${policy.toUpperCase()} seed ${seed}. Trajectory records are preserved for seeds 10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099.`;
      }
      simulationInstance.setPrimaryTrajectory(null);
      return;
    }

    if (emptyOverlay) emptyOverlay.style.display = "none";

    // Precompute cumulative return
    let cum = 0;
    cumulativeReturns = primaryData.steps.map((s) => {
      cum += s.reward;
      return cum;
    });

    simulationInstance.setPrimaryTrajectory(primaryData);

    const scrubber = document.querySelector("#sim-scrubber");
    if (scrubber) {
      scrubber.max = String(primaryData.steps.length - 1);
      scrubber.value = "0";
    }

    // Secondary Comparison Trajectory
    if (replayState.comparisonEnabled) {
      const compData = await loadTrajectory(replayState.comparisonPolicy, seed);
      simulationInstance.setComparisonTrajectory(compData);
      updateComparisonMetrics(primaryData, compData);
    } else {
      simulationInstance.setComparisonTrajectory(null);
    }

    setPlayButtonState(false);
    updateOutcomeBadge(false);
  }

  // Synchronously bind all playback controls
  const playBtn = document.querySelector("#sim-play-btn");
  playBtn?.addEventListener("click", () => {
    const isPlaying = simulationInstance.togglePlay();
    setPlayButtonState(isPlaying);
    if (isPlaying) {
      updateOutcomeBadge(false);
    }
  });

  document.querySelector("#sim-restart-btn")?.addEventListener("click", () => {
    simulationInstance.restart();
    setPlayButtonState(false);
    updateOutcomeBadge(false);
  });

  document.querySelector("#sim-prev-btn")?.addEventListener("click", () => {
    simulationInstance.stepBackward();
    setPlayButtonState(false);
  });

  document.querySelector("#sim-next-btn")?.addEventListener("click", () => {
    simulationInstance.stepForward();
    setPlayButtonState(false);
  });

  document.querySelector("#sim-scrubber")?.addEventListener("input", (e) => {
    simulationInstance.seek(Number(e.target.value));
  });

  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".speed-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const speed = Number(btn.getAttribute("data-speed"));
      simulationInstance.setSpeed(speed);
      replayState.speed = speed;
    });
  });

  document.querySelector("#sim-fullscreen-btn")?.addEventListener("click", () => {
    const wrapper = document.querySelector("#sim-canvas-wrapper");
    if (!document.fullscreenElement) {
      wrapper?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  document.querySelector("#sim-empty-reset-btn")?.addEventListener("click", () => {
    replayState.primarySeed = 10000;
    const sSelect = document.querySelector("#sim-seed-select");
    if (sSelect) sSelect.value = "10000";
    loadActiveFlight();
  });

  // Pilot & Seed Dropdowns
  const pilotSelect = document.querySelector("#sim-pilot-select");
  pilotSelect?.addEventListener("change", (e) => {
    replayState.primaryPolicy = e.target.value;
    loadActiveFlight();
  });

  const seedSelect = document.querySelector("#sim-seed-select");
  seedSelect?.addEventListener("change", (e) => {
    replayState.primarySeed = Number(e.target.value);
    loadActiveFlight();
  });

  // Dual Comparison Controls
  const dualToggle = document.querySelector("#sim-dual-toggle");
  const compDrawer = document.querySelector("#comparison-drawer");
  const compPilotSelect = document.querySelector("#sim-comparison-pilot");

  dualToggle?.addEventListener("change", (e) => {
    replayState.comparisonEnabled = e.target.checked;
    if (compDrawer) compDrawer.style.display = e.target.checked ? "block" : "none";
    loadActiveFlight();
  });

  compPilotSelect?.addEventListener("change", (e) => {
    replayState.comparisonPolicy = e.target.value;
    if (replayState.comparisonEnabled) {
      loadActiveFlight();
    }
  });

  // Preset Highlights & Story Chips
  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".preset-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");

      const preset = chip.getAttribute("data-preset");
      if (preset === "d2-case") {
        replayState.primaryPolicy = "d2";
        replayState.primarySeed = 10000;
        replayState.comparisonEnabled = false;
      } else if (preset === "c1-safe") {
        replayState.primaryPolicy = "c1";
        replayState.primarySeed = 10005;
        replayState.comparisonEnabled = false;
      } else if (preset === "baseline-standard") {
        replayState.primaryPolicy = "baseline";
        replayState.primarySeed = 10042;
        replayState.comparisonEnabled = false;
      } else if (preset === "d1-loiter") {
        replayState.primaryPolicy = "d1";
        replayState.primarySeed = 10002;
        replayState.comparisonEnabled = false;
      } else if (preset === "compare-c1-base") {
        replayState.primaryPolicy = "c1";
        replayState.comparisonPolicy = "baseline";
        replayState.primarySeed = 10005;
        replayState.comparisonEnabled = true;
      }

      if (pilotSelect) pilotSelect.value = replayState.primaryPolicy;
      if (seedSelect) seedSelect.value = String(replayState.primarySeed);
      if (dualToggle) dualToggle.checked = replayState.comparisonEnabled;
      if (compDrawer) compDrawer.style.display = replayState.comparisonEnabled ? "block" : "none";
      if (compPilotSelect) compPilotSelect.value = replayState.comparisonPolicy;

      loadActiveFlight();
    });
  });

  // Story Card Load Buttons
  document.querySelectorAll("[data-load-flight]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [p, s] = btn.getAttribute("data-load-flight").split(":");
      replayState.primaryPolicy = p;
      replayState.primarySeed = Number(s);
      replayState.comparisonEnabled = false;

      if (pilotSelect) pilotSelect.value = p;
      if (seedSelect) seedSelect.value = s;
      if (dualToggle) dualToggle.checked = false;
      if (compDrawer) compDrawer.style.display = "none";

      loadActiveFlight();
      document.querySelector("#sim-main-card")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Flight History Browser logic
  function renderBrowserTable() {
    const tbody = document.querySelector("#browser-table-body");
    const pageInfo = document.querySelector("#browser-page-info");
    const prevBtn = document.querySelector("#browser-prev-btn");
    const nextBtn = document.querySelector("#browser-next-btn");
    if (!tbody || !replayState.manifest) return;

    const filtered = filterEpisodes(replayState.manifest.episodes, {
      policy: replayState.browserPolicy,
      outcome: replayState.browserOutcome,
      hasReplayOnly: replayState.browserReplayOnly,
      searchQuery: replayState.browserSearch
    });

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / replayState.pageSize));
    replayState.browserPage = Math.min(replayState.browserPage, totalPages);

    const startIdx = (replayState.browserPage - 1) * replayState.pageSize;
    const endIdx = Math.min(startIdx + replayState.pageSize, totalCount);
    const pageItems = filtered.slice(startIdx, endIdx);

    if (pageInfo) {
      pageInfo.textContent = totalCount === 0
        ? "No matching episodes found"
        : `Showing ${startIdx + 1}–${endIdx} of ${totalCount} episodes (Page ${replayState.browserPage} of ${totalPages})`;
    }

    if (prevBtn) prevBtn.disabled = replayState.browserPage <= 1;
    if (nextBtn) nextBtn.disabled = replayState.browserPage >= totalPages;

    if (pageItems.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 32px; color: var(--text-muted);">
            No evaluation episodes match your filter criteria.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = pageItems.map((ep) => {
      const policyObj = getPolicy(ep.policy);
      const outcomeClass = ep.outcome === "landing_candidate" ? "positive-val" : ep.outcome === "time_limit_truncated" ? "warning-val" : "negative-val";
      const outcomeLabel = ep.outcome === "landing_candidate" ? "Candidate" : ep.outcome === "time_limit_truncated" ? "Time Limit" : "Crash / OOB";
      const contactStr = `L: ${ep.left_contact ? "✓" : "—"} · R: ${ep.right_contact ? "✓" : "—"}`;

      return `
        <tr>
          <td>
            <span class="badge" style="border-color: ${policyObj?.color || "var(--cyan)"}; color: ${policyObj?.color || "var(--cyan)"};">
              ${policyObj?.short || ep.policy.toUpperCase()}
            </span>
          </td>
          <td class="num"><strong>${ep.seed}</strong></td>
          <td><span class="${outcomeClass}">${outcomeLabel}</span></td>
          <td class="num"><strong class="${ep.return >= 0 ? "positive-val" : "negative-val"}">${(ep.return >= 0 ? "+" : "") + ep.return.toFixed(1)}</strong></td>
          <td class="num">${ep.steps}</td>
          <td style="font-family: var(--font-mono); font-size: 0.75rem;">${contactStr}</td>
          <td style="text-align: center;">
            ${
              ep.has_replay
                ? `<button type="button" class="button primary" data-play-flight="${ep.policy}:${ep.seed}" style="padding: 4px 10px; font-size: 0.72rem;">Replay ▷</button>`
                : `<button type="button" class="button ghost" data-no-replay="${ep.seed}" style="padding: 4px 8px; font-size: 0.7rem; opacity: 0.65;">Audit Only</button>`
            }
          </td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll("[data-play-flight]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [policy, seed] = btn.getAttribute("data-play-flight").split(":");
        replayState.primaryPolicy = policy;
        replayState.primarySeed = Number(seed);
        replayState.comparisonEnabled = false;

        if (pilotSelect) pilotSelect.value = policy;
        if (seedSelect) seedSelect.value = seed;
        if (dualToggle) dualToggle.checked = false;
        if (compDrawer) compDrawer.style.display = "none";

        loadActiveFlight();
        document.querySelector("#sim-main-card")?.scrollIntoView({ behavior: "smooth" });
      });
    });

    tbody.querySelectorAll("[data-no-replay]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const seed = btn.getAttribute("data-no-replay");
        alert(`Detailed per-step trajectory files are archived for key evaluation seeds [10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099]. Seed ${seed} was fully audited in the 100-seed summary.`);
      });
    });
  }

  // Browser filter listeners
  document.querySelector("#browser-filter-policy")?.addEventListener("change", (e) => {
    replayState.browserPolicy = e.target.value;
    replayState.browserPage = 1;
    renderBrowserTable();
  });

  document.querySelector("#browser-filter-outcome")?.addEventListener("change", (e) => {
    replayState.browserOutcome = e.target.value;
    replayState.browserPage = 1;
    renderBrowserTable();
  });

  document.querySelector("#browser-filter-replay")?.addEventListener("change", (e) => {
    replayState.browserReplayOnly = e.target.checked;
    replayState.browserPage = 1;
    renderBrowserTable();
  });

  document.querySelector("#browser-search-input")?.addEventListener("input", (e) => {
    replayState.browserSearch = e.target.value;
    replayState.browserPage = 1;
    renderBrowserTable();
  });

  document.querySelector("#browser-prev-btn")?.addEventListener("click", () => {
    if (replayState.browserPage > 1) {
      replayState.browserPage--;
      renderBrowserTable();
    }
  });

  document.querySelector("#browser-next-btn")?.addEventListener("click", () => {
    replayState.browserPage++;
    renderBrowserTable();
  });

  // Background data loading
  loadActiveFlight();

  loadManifest().then((manifest) => {
    replayState.manifest = manifest;
    if (seedSelect) {
      const replaySeeds = new Set(manifest.replay_seeds || [10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099]);
      seedSelect.innerHTML = Array.from({ length: 100 }, (_, i) => 10000 + i)
        .map((seed) => {
          const isReplay = replaySeeds.has(seed);
          const selected = seed === replayState.primarySeed ? "selected" : "";
          return `<option value="${seed}" ${selected}>Seed ${seed} ${isReplay ? "[Replay Ready]" : "[Audit Record]"}</option>`;
        })
        .join("");
    }
    renderBrowserTable();
  });
}

/**
 * Initializes and updates theme toggle button icon and accessible label.
 */
function updateThemeToggleLabel() {
  const toggle = document.querySelector("#theme-toggle");
  if (!toggle) return;
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  toggle.setAttribute("aria-label", isLight ? "Switch to dark research theme" : "Switch to light theme");
  toggle.innerHTML = isLight
    ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
    : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
}

/**
 * Primary View Router
 */
function renderView() {
  const route = location.hash.slice(1) || "overview";

  // Clean up any running simulation animation frame and resize observer
  if (simulationInstance) {
    simulationInstance.destroy();
    simulationInstance = null;
  }

  const views = {
    overview: renderOverview,
    replay: renderReplay,
    experiments: renderExperiments,
    analysis: renderAnalysis,
    behavior: renderBehavior,
    methodology: renderMethodology
  };

  const renderer = views[route] || renderOverview;
  app.innerHTML = renderer();
  bindEvents();
  window.scrollTo({ top: 0, behavior: "instant" });
}

// Initialize theme from storage (default to dark-first research interface)
const storedTheme = localStorage.getItem("rocketmind-theme");
if (storedTheme === "light") {
  document.documentElement.setAttribute("data-theme", "light");
} else {
  document.documentElement.setAttribute("data-theme", "dark");
}

window.addEventListener("DOMContentLoaded", () => {
  updateThemeToggleLabel();
});

// Global Escape key listener to close modal
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closePolicyDetailModal();
  }
});

window.addEventListener("hashchange", renderView);
renderView();
