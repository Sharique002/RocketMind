# RocketMind — AI/ML Research Platform & LunarLander Flight Replay Dashboard

[![Cypress E2E](https://img.shields.io/badge/cypress-40%2F40%20passing-059669?style=flat-square&logo=cypress)](cypress/e2e)
[![Verification](https://img.shields.io/badge/unit%20tests-14%2F14%20passing-34d399?style=flat-square)](#16-testing-instructions)
[![Dependencies](https://img.shields.io/badge/runtime-zero%20external%20js-a78bfa?style=flat-square)](#6-technology-stack)
[![Environment](https://img.shields.io/badge/environment-Gymnasium%20LunarLander--v3-fb923c?style=flat-square)](#2-project-overview)
[![License](https://img.shields.io/badge/license-MIT-38bdf8?style=flat-square)](#license)

---

## 1. Project Title

**RocketMind — Reinforcement Learning Reward-Shaping Research Dashboard & Interactive Flight Telemetry Viewer**

---

## 2. Project Overview

**RocketMind** is an evidence-driven AI/ML research web application and trajectory visualization suite investigating how reward shaping affects the observed performance, flight stability, and failure pathologies of Proximal Policy Optimization (PPO) agents in Gymnasium `LunarLander-v3`.

The platform audits four recorded policy configurations (`Baseline`, `C1`, `D1`, `D2`) across 100 common deterministic evaluation seeds (`10000–10099`) and extends the analytical dashboard with a physically grounded 2D Canvas Flight Replay and Telemetry Viewer (`#replay`).

### Epistemic & Scientific Guardrails

1. **Training Reward vs. Evaluation Reward:** Shaping wrappers were used during training, whereas all reported evaluation returns reflect strictly the original Gymnasium environment reward.
2. **Observed Performance vs. Causal Claims:** Summary figures reflect single recorded training seeds (`42`) and paired evaluation runs; they do not assert replicated causal laws across random seeds.
3. **Landing Candidates vs. Verified Landings:** Episodes scoring $\ge 200$ are reported as terminal landing candidates rather than independently confirmed physical landings.
4. **Diagnostic Proxies vs. Physical States:** Historical "airborne" heuristics flagged any state lacking simultaneous two-leg contact as airborne, causing one-leg ground contact to appear in airborne proxy counts.
5. **Replay Telemetry vs. Live Telemetry:** Simulation state readouts display recorded deterministic Box2D transitions (`Replay Telemetry`), never simulated live training streams.

---

## 3. Problem Statement

Reward shaping is commonly used in deep reinforcement learning to accelerate sparse-reward control tasks. However, poorly bounded hover or shaping bonuses can induce subtle reward-exploiting behaviors—such as mid-air loitering or prolonged single-leg ground contact—that inflate training objectives while degrading true landing completion. Researchers and technical reviewers need transparent statistical comparisons, per-seed uncertainty intervals, and step-level trajectory inspection tools to distinguish genuine landing competence from metric artifacts.

---

## 4. Project Objectives

- Communicate quantitative evaluation results across **Baseline**, **C1**, **D1**, and **D2** policies accurately with full underlying numeric precision.
- Present paired statistical differences vs. Baseline alongside percentile bootstrap 95% confidence intervals and win percentages across common seeds `10000–10099`.
- Surface methodological caveats explicitly, including missing historical C1 configuration/wrapper artifacts and single-training-seed limitations.
- Provide an interactive 2D simulation replay viewer mapped directly to Gymnasium `LunarLander-v3` Box2D observations (`x`, `y`, `vx`, `vy`, `angle`, `angular_velocity`, leg contacts, action, reward).
- Enable reproducible offline trajectory generation (`scripts/generate_flight_histories.py`) and end-to-end automated testing (`node test/data-validation.test.js` and Cypress).

---

## 5. Main Features

### Evaluated Policy Summary

| Policy | Reward Design Concept | Mean Return | Median Return | Std. Dev | $\ge 200$ Return | Paired $\Delta$ vs Baseline [95% CI] | Seed Win % |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline** | Default Gymnasium reward | `160.0032` | `202.0090` | `98.5732` | `54%` | — | — |
| **C1** | Potential-based reward shaping | **`234.9947`** | **`252.7178`** | **`67.8932`** | **`91%`** | **`+74.99`** `[+55.26, +95.62]` | **`94%`** |
| **D1** | Deliberately flawed hovering bonus | `139.1312` | `170.4538` | `84.5002` | `13%` | **`−20.87`** `[−38.76, −2.65]` | `19%` |
| **D2** | Corrected hover reward (nonterminal only) | `198.7887` | `225.6938` | `74.6105` | `74%` | **`+38.79`** `[+18.67, +59.47]` | **`79%`** |

### Application Views (Hash-Routed SPA)

- **`#overview` (Research Overview):** Benchmark KPIs, comparative mean return bar chart anchored at zero, canonical summary table, and empirical findings.
- **`#replay` (Interactive Flight Replay & Telemetry):**
  - Data-driven HTML5 Canvas 2D lunar terrain, landing pad at $x=0$, lander chassis, contact sensors, main engine plume, and left/right RCS flames.
  - Playback engine operating at 50 Hz base physics cadence with Play/Pause, Restart, Step Forward/Back, timeline scrubber, speed multipliers (`0.25x`–`4.0x`), and Fullscreen mode.
  - Synchronized 10-channel **Replay Telemetry** dashboard + thruster status bar.
  - **Dual-Pilot Overlay Mode** comparing two policies on identical seeds with step count, return, fuel firing, and outcome comparisons.
  - Guided Case Study cards (highlighting **D2 Seed 10000**: 1,000 steps, return `93.947`, `789` single-leg steps, `211` zero-leg steps, `0` dual-leg steps, `749` low-motion qualifying steps, truncated at time limit).
  - Searchable **Flight History Browser** indexing 400 evaluation records across seeds `10000–10099` with explicit empty states for unarchived per-step seeds.
- **`#experiments` (Experiment Explorer):** Multi-policy toggles, Mean vs. Median switcher, $\pm$ SD whisker toggle, reset controls, and deep-dive specification modals.
- **`#analysis` (Statistical Analysis):** Paired evaluation table, Forest Plot SVG with vertical zero-reference line, win percentages, bootstrap methodology walkthrough, and single-seed warning.
- **`#behavior` (Trajectory & Behavior Analysis):** Episode lengths, hover condition percentages, critical historical proxy caveat, grouped SVG diagnostics chart, D2 Seed 10000 audit panel, and prolonged one-leg contact prevalence table.
- **`#methodology` (Methodology & Reproducibility):** PPO (`[64, 64]` MLP) settings, 6 recorded audit limitations, 5-point future work roadmap, and provenance boundary statements.

---

## 6. Technology Stack

- **Frontend Core:** Vanilla JavaScript (ES Modules, zero runtime browser dependencies), semantic HTML5, custom CSS Design Tokens (`src/styles.css`) supporting Dark-First and Light themes (`localStorage` persistence).
- **2D Rendering & Charts:** Custom HTML5 Canvas 2D simulation engine (`src/simulation.js`) and accessible inline SVG chart generator (`src/charts.js`).
- **Trajectory & Data Generation (Offline Python):** Python 3.11+, Gymnasium `LunarLander-v3`, Box2D (`scripts/generate_flight_histories.py`, `scripts/d2_case_study.py`).
- **Automated Testing:** Node.js native test assertions (`test/data-validation.test.js`), Cypress E2E (`cypress.config.js`, 8 specs / 40 tests), Headless Chrome visual inspection (`test/visual-check.py`).

---

## 7. Architecture Overview

RocketMind uses a **zero-build static ES-module SPA architecture** coupled with pre-generated deterministic JSON trajectory archives:

```text
  [Offline Python Pipelines]                  [Static Web Application]
  scripts/generate_flight_histories.py  --->  metrics/flight_history/manifest.json
  scripts/d2_case_study.py              --->  metrics/flight_history/{policy}/{seed}.json
                                                        |
                                                        v (fetch + schema validation)
  index.html ---> src/app.js (Hash Router & Views) <---> src/flightHistory.js
                    |        |              |
                    v        v              v
              src/data.js  src/charts.js  src/simulation.js (50Hz Canvas Engine)
```

---

## 8. System Components

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| **Application Router & Controller** | `src/app.js` | Client-side routing (`#overview`, `#replay`, `#experiments`, `#analysis`, `#behavior`, `#methodology`), reactive UI controls, telemetry synchronization, and browser filtering. |
| **Canonical Research Dataset** | `src/data.js` | Immutable canonical metrics, paired statistics, trajectory diagnostics, audit limitations, formatting utilities, and `validateDataset()`. |
| **Flight History Data Access** | `src/flightHistory.js` | Fetches and caches `manifest.json` and per-step trajectory files, validates numeric fields (`validateTrajectory`), and filters episodes (`filterEpisodes`). |
| **2D Physics Simulation Canvas** | `src/simulation.js` | Maps Box2D state vectors `(x, y, angle)` to screen pixels, renders main/RCS plumes, leg contact highlights, ghost comparison landers, and handles sub-step interpolation. |
| **SVG Chart Engine** | `src/charts.js` | Renders accessible horizontal bar charts with optional SD whiskers, percentile bootstrap forest plots, and grouped behavior bar charts. |
| **Trajectory Generator Scripts** | `scripts/*.py` | Reproducible Gymnasium `LunarLander-v3` rollout generators exporting calibrated JSON replays and 400-episode manifests. |

---

## 9. Complete Project Directory Structure

```text
RocketMind/
├── .env.example                                  # Sanitized configuration template (no secrets)
├── .gitattributes                                # Cross-platform text/LF normalization
├── .gitignore                                    # Excludes node_modules, .env*, caches, screenshots
├── README.md                                     # Complete technical documentation
├── cypress.config.js                             # Cypress E2E configuration
├── index.html                                    # SPA shell and navigation structure
├── package-lock.json                             # Exact npm dependency lockfile
├── package.json                                  # Project metadata and npm scripts
├── cypress/
│   └── e2e/
│       ├── 01_navigation_and_theme.cy.js         # Routing, active nav, dark/light persistence
│       ├── 02_research_overview.cy.js            # Hero boundaries, KPIs, overview table & chart
│       ├── 03_experiment_explorer.cy.js          # Reactive policy filters, SD toggle, detail modal
│       ├── 04_statistical_analysis.cy.js         # Paired results, Forest plot, single-seed caveats
│       ├── 05_trajectory_behavior.cy.js          # Proxy caveats, diagnostic chart, D2 case study
│       ├── 06_methodology_reproducibility.cy.js  # Hyperparameters, 6 limitations, future work
│       ├── 07_mobile_responsiveness.cy.js        # Mobile drawer and zero horizontal overflow check
│       └── 08_flight_replay_and_telemetry.cy.js  # Canvas simulation, telemetry, dual-mode, browser
├── metrics/
│   └── flight_history/
│       ├── manifest.json                         # Index of 400 evaluation records (10000–10099)
│       ├── baseline/*.json                       # 8 archived per-step baseline replays
│       ├── c1/*.json                             # 8 archived per-step C1 replays
│       ├── d1/*.json                             # 8 archived per-step D1 replays
│       └── d2/*.json                             # 8 archived per-step D2 replays (incl. seed 10000)
├── scripts/
│   ├── d2_case_study.py                          # D2 seed-10000 diagnostic trajectory generator
│   └── generate_flight_histories.py              # Gymnasium LunarLander-v3 rollout pipeline
├── src/
│   ├── app.js                                    # Application view renderer & event controller
│   ├── charts.js                                 # Accessible SVG chart generators
│   ├── data.js                                   # Canonical dataset & validation routines
│   ├── flightHistory.js                          # Async trajectory loader, cache & validator
│   ├── simulation.js                             # HTML5 Canvas 2D lander simulation engine
│   └── styles.css                                # Design tokens, responsive grids & light/dark styles
└── test/
    ├── data-validation.test.js                   # Node.js unit test suite (14 tests)
    └── visual-check.py                           # Headless Chrome route screenshot verifier
```

> **Artifact Note:** Pretrained binary PPO `.zip` model archives and raw historical C1 configuration JSONs were not present in the local project directory prior to repository migration and remain documented under [Reproducibility Limitations](#reproducibility-limitations).

---

## 10. Prerequisites

- **Node.js 18+** and **npm** (required for test execution, syntax validation, and Cypress)
- **Python 3.8+** (required for the built-in static HTTP development server and optional trajectory regeneration)
- **Google Chrome** (for headless Cypress E2E execution)
- *(Optional for regenerating trajectories in `scripts/`)* Python packages: `gymnasium[box2d]`

---

## 11. Installation Instructions

Clone the repository using Git and enter the project directory:

```bash
git clone https://github.com/Sharique002/RocketMind.git
cd RocketMind
```

---

## 12. Dependency Installation

Install JavaScript test dependencies cleanly from the lockfile:

```bash
npm ci
```

*(Optional)* If you plan to re-run offline Python simulation scripts in `scripts/`:

```bash
python -m venv .venv
source .venv/bin/activate   # On Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install "gymnasium[box2d]"
```

---

## 13. Environment Configuration

RocketMind requires **zero backend API keys, database URLs, or secrets** to serve the dashboard. All configuration options are optional developer conveniences documented in `.env.example`:

1. Inspect `.env.example`.
2. If overriding defaults locally (such as custom screenshot output directories or port):
   ```bash
   cp .env.example .env
   ```
3. Never commit `.env` files or personal system credentials. `.gitignore` excludes all `.env*` files except `.env.example`.

---

## 14. Database Setup

RocketMind does not use an external relational or NoSQL database server. Structured experiment state is stored locally in:

- **`src/data.js`:** Typed JavaScript constants verified on load and via `validateDataset()`.
- **`metrics/flight_history/manifest.json`:** 400-episode JSON summary index across `Baseline`, `C1`, `D1`, and `D2` (`seeds 10000–10099`).
- **`metrics/flight_history/{policy}/{seed}.json`:** 32 archived per-step trajectory datasets (`seeds 10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099`).
- **Browser `localStorage`:** Stores UI theme preference (`rocketmind-theme`) solely in the user's browser.

No database migrations or external seeding daemons are needed.

---

## 15. Local Execution Instructions

1. Start the local static HTTP server on port `4173`:

   ```bash
   npm run dev
   # Equivalent to: python -m http.server 4173
   ```

2. Open your browser to:
   - Dashboard Overview: `http://127.0.0.1:4173/#overview`
   - Flight Simulation Replay: `http://127.0.0.1:4173/#replay`

*(Note: Serve over HTTP rather than opening `index.html` via `file://` so ES module imports and trajectory `fetch()` requests satisfy browser CORS rules.)*

---

## 16. Testing Instructions

### 1. Syntax Validation

Verifies ES module syntax across all files in `src/`:

```bash
npm run check
```

### 2. Automated Unit Data Integrity Suite (14 Tests)

Validates canonical metrics, statistical intervals, programmatic SVG chart generation, `manifest.json` completeness, `filterEpisodes()`, and `D2 Seed 10000` trajectory values:

```bash
npm test
```

### 3. Cypress End-to-End Test Suite (40 Tests across 8 Specs)

Ensure the static server (`npm run dev`) is running on `http://127.0.0.1:4173`, then run Cypress in headless Chrome:

```bash
npm run test:e2e
```

Or launch the interactive Cypress runner:

```bash
npm run cypress:open
```

---

## 17. Build Instructions

RocketMind intentionally ships zero bundling overhead—modern browsers load the standards-compliant ES modules (`index.html` + `src/*.js`) directly without Webpack, Vite, or TypeScript transpilation.

For production verification before static deployment:

```bash
npm run check && npm test
```

Verify both checks exit with code `0`.

---

## 18. Deployment Instructions

Deploy the repository root (`./`) to any static file host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, or an Nginx container) with zero build command required:

- **Publish / Root Directory:** `.`
- **Entry File:** `index.html`
- **Required Asset Directories:** `src/` and `metrics/flight_history/`

**Nginx Container Example:**

```dockerfile
FROM nginx:alpine
COPY index.html /usr/share/nginx/html/
COPY src /usr/share/nginx/html/src
COPY metrics /usr/share/nginx/html/metrics
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 19. Troubleshooting

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| Blank screen or CORS error opening `index.html` | Opened directly via `file://` instead of HTTP server | Run `npm run dev` (`python -m http.server 4173`) and visit `http://127.0.0.1:4173`. |
| Flight replay canvas shows `Full Per-Step Trajectory Not Archived` | Selected seed outside the 8 archived replay seeds | Select a replay-ready seed (`10000`, `10001`, `10002`, `10005`, `10010`, `10020`, `10042`, `10099`) or review aggregate stats in the browser table. |
| `npm run test:e2e` fails with connection refused | Local server on port `4173` is not running | Start `npm run dev` in a separate terminal before running `npm run test:e2e`. |
| `scripts/generate_flight_histories.py` fails importing `gymnasium` | Virtualenv lacks Box2D dependencies | Install `pip install "gymnasium[box2d]"`. |

---

## 20. Contribution Guidelines

1. Preserve all canonical numerical precision in `src/data.js` and `metrics/flight_history/`.
2. Maintain strict scientific framing—never present heuristic proxy metrics as verified physical outcomes or replay logs as live model inference.
3. Run `npm run check`, `npm test`, and `npm run test:e2e` before opening any pull request.
4. Keep `.gitignore` and `.env.example` free of sensitive credentials or machine-specific paths.

---

## Reproducibility Limitations

1. **Historical C1 configuration JSON** was not found at the expected path during the audit.
2. **Historical C1 wrapper source** was not recovered from the searched project files.
3. The inspected in-memory **D2 wrapper** does not independently prove the exact implementation used during original training.
4. Each policy was trained using **one recorded training seed (`42`)**; evaluation confidence intervals reflect sampled evaluation seeds (`10000–10099`), not variation across independent training runs.
5. Trajectory airborne proxies rely on **historical contact-state heuristics** where single-leg contact counted as airborne.
6. Terminal reward thresholds ($\ge 200$) classify **landing candidates** rather than independently verified physical landings.

---

## License

MIT License. Built for AI/ML engineering portfolios, reinforcement-learning technical audits, and reproducible research demonstrations.
