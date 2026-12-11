/**
 * @file RocketMind Canonical Dataset & Provenance Layer
 * Sourced directly from verified experiment summary records for Gymnasium LunarLander-v3.
 * Preserves full numerical precision while providing formatting helpers.
 * Never exposes model binaries, private filesystem paths, or unverified claims.
 */

/**
 * @typedef {Object} PolicySummary
 * @property {string} id Unique policy key ('baseline' | 'c1' | 'd1' | 'd2')
 * @property {string} short Short code for labels
 * @property {string} name Full human-readable policy title
 * @property {string} color Distinctive hex color code for visual distinction
 * @property {string} badge Category badge
 * @property {string} description Architectural & reward shaping description
 * @property {string} wrapperNotes Historical wrapper and audit notes
 * @property {number} mean Mean return over 100 evaluation episodes
 * @property {number} median Median return over 100 evaluation episodes
 * @property {number} std Standard deviation of evaluation returns
 * @property {number} above200 Percentage of episodes scoring >= 200 (terminal success threshold candidate)
 * @property {number} trainSeed Recorded random seed used for training
 * @property {number} timesteps Recorded training steps (1,000,000)
 * @property {number} evalEpisodes Number of deterministic evaluation episodes (100)
 */

/**
 * Global experiment metadata and verified evaluation setup.
 */
export const experimentMeta = {
  projectName: "RocketMind",
  projectSubtitle: "Reinforcement Learning Research Platform",
  environment: "Gymnasium LunarLander-v3",
  algorithm: "PPO (Proximal Policy Optimization)",
  policyArchitecture: "MLP Policy [64, 64] (recorded for baseline)",
  trainingBudget: "≈ 1,000,000 timesteps per policy",
  timesteps: 1000000,
  trainingSeed: 42,
  evaluationSeeds: {
    start: 10000,
    end: 10099,
    count: 100
  },
  evaluationProtocol: "Deterministic actions on common environment reset seeds (10000–10099)",
  evaluationReward: "Original environment reward (without reward-shaping wrapper)",
  provenance: "Verified experiment values from the recorded RocketMind evaluation audit."
};

/**
 * The four evaluated PPO policies and their observed returns.
 * @type {PolicySummary[]}
 */
export const policies = [
  {
    id: "baseline",
    short: "Baseline",
    name: "Baseline PPO",
    color: "#94a3b8", // Slate
    badge: "Reference",
    description: "Original LunarLander reward. Reference policy for comparisons.",
    wrapperNotes: "Trained directly with the default Gymnasium LunarLander-v3 reward function without additional bonus or potential wrapper.",
    mean: 160.0032,
    median: 202.0090,
    std: 98.5732,
    above200: 54,
    trainSeed: 42,
    timesteps: 1000000,
    evalEpisodes: 100
  },
  {
    id: "c1",
    short: "C1",
    name: "C1 — Potential-Based Reward Shaping",
    color: "#38bdf8", // Cyan / Sky
    badge: "Highest Observed",
    description: "Potential-based reward-shaping experiment. Strongest observed performance among the four evaluated policies.",
    wrapperNotes: "Audited finding: The exact historical C1 wrapper and training code were not recovered during the recorded audit. Do not present an inferred implementation as independently verified historical source code.",
    mean: 234.9947,
    median: 252.7178,
    std: 67.8932,
    above200: 91,
    trainSeed: 42,
    timesteps: 1000000,
    evalEpisodes: 100
  },
  {
    id: "d1",
    short: "D1",
    name: "D1 — Deliberately Flawed Hovering Incentive",
    color: "#fb923c", // Amber / Orange
    badge: "Deliberately Flawed",
    description: "A small per-step bonus for satisfying low-speed, low-angle, and low-angular-velocity thresholds. The deliberately flawed design performed worse than baseline on paired returns.",
    wrapperNotes: "The unconstrained hovering bonus incentivized loitering in mid-air to accumulate step bonuses rather than expediting a safe descent to the landing pad.",
    mean: 139.1312,
    median: 170.4538,
    std: 84.5002,
    above200: 13,
    trainSeed: 42,
    timesteps: 1000000,
    evalEpisodes: 100
  },
  {
    id: "d2",
    short: "D2",
    name: "D2 — Corrected Hover Reward",
    color: "#a78bfa", // Violet
    badge: "Corrected Hover",
    description: "A hover bonus applied only on qualifying nonterminal and nontruncated transitions in the inspected in-memory wrapper. Its observed performance exceeded baseline but remained below C1.",
    wrapperNotes: "Inspection caveat: The inspected in-memory D2 wrapper does not independently prove the exact implementation used during its original training run.",
    mean: 198.7887,
    median: 225.6938,
    std: 74.6105,
    above200: 74,
    trainSeed: 42,
    timesteps: 1000000,
    evalEpisodes: 100
  }
];

/**
 * Paired seed statistical comparisons versus Baseline.
 * Both model and baseline were evaluated on the identical 100 common reset seeds (10000–10099).
 */
export const pairedResults = [
  {
    id: "c1",
    targetId: "c1",
    label: "C1 − Baseline",
    targetShort: "C1",
    mean: 74.99,
    median: 52.45,
    modelWins: 94,
    baselineWins: 6,
    ci: [55.26, 95.62],
    ciFormatted: "[+55.26, +95.62]",
    interpretation: "Strong, statistically significant positive paired gain across evaluation seeds."
  },
  {
    id: "d1",
    targetId: "d1",
    label: "D1 − Baseline",
    targetShort: "D1",
    mean: -20.87,
    median: -32.78,
    modelWins: 19,
    baselineWins: 81,
    ci: [-38.76, -2.65],
    ciFormatted: "[−38.76, −2.65]",
    interpretation: "Negative paired return shift; baseline outperformed D1 on 81% of common seeds."
  },
  {
    id: "d2",
    targetId: "d2",
    label: "D2 − Baseline",
    targetShort: "D2",
    mean: 38.79,
    median: 22.31,
    modelWins: 79,
    baselineWins: 21,
    ci: [18.67, 59.47],
    ciFormatted: "[+18.67, +59.47]",
    interpretation: "Clear positive improvement over baseline, though still substantially lower than C1."
  }
];

/**
 * Recorded trajectory diagnostic metrics across the four policies.
 */
export const trajectoryMetrics = [
  {
    id: "episodeLength",
    label: "Mean episode length",
    unit: "steps",
    description: "Average number of simulation steps before termination or truncation.",
    values: {
      baseline: 428.4,
      c1: 324.4,
      d1: 664.7,
      d2: 412.9
    },
    displayValues: [428.4, 324.4, 664.7, 412.9]
  },
  {
    id: "hoverConditions",
    label: "Steps satisfying hover conditions",
    unit: "%",
    description: "Percentage of total steps meeting low-speed, low-tilt, and low-angular-velocity criteria.",
    values: {
      baseline: 18.06,
      c1: 14.00,
      d1: 25.16,
      d2: 18.51
    },
    displayValues: [18.06, 14.00, 25.16, 18.51]
  },
  {
    id: "airborneProxy",
    label: "Airborne-hover proxy (historical contact heuristic)",
    unit: "%",
    description: "Fraction of steps counted by the historical heuristic where both legs were not simultaneously touching ground.",
    isDiagnosticProxy: true,
    values: {
      baseline: 10.05,
      c1: 2.54,
      d1: 18.96,
      d2: 8.60
    },
    displayValues: [10.05, 2.54, 18.96, 8.60]
  },
  {
    id: "longestRun",
    label: "Mean longest airborne-hover proxy run",
    unit: "steps",
    description: "Average maximum consecutive steps fulfilling the airborne hover heuristic per episode.",
    isDiagnosticProxy: true,
    values: {
      baseline: 14.4,
      c1: 6.6,
      d1: 32.6,
      d2: 21.8
    },
    displayValues: [14.4, 6.6, 32.6, 21.8]
  },
  {
    id: "maximumRun",
    label: "Maximum observed run",
    unit: "steps",
    description: "The absolute longest contiguous sequence of airborne-hover proxy steps observed in any single episode.",
    isDiagnosticProxy: true,
    values: {
      baseline: 88,
      c1: 78,
      d1: 317,
      d2: 732
    },
    displayValues: [88, 78, 317, 732]
  },
  {
    id: "timeLimit",
    label: "Time-limit episodes",
    unit: "episodes",
    description: "Count of episodes hitting the 1,000-step environment truncation ceiling (out of 100).",
    values: {
      baseline: 4,
      c1: 1,
      d1: 7,
      d2: 6
    },
    displayValues: [4, 1, 7, 6]
  }
];

/**
 * D2 Seed-10000 Deep Dive Case Study.
 * Documents incomplete landing behavior with single-leg contact rather than confirmed mid-air hover.
 */
export const caseStudy = {
  policyId: "d2",
  policyName: "D2 — Corrected Hover Reward",
  seed: 10000,
  label: "D2 · Evaluation Seed 10000 Audit",
  episodeLength: 1000,
  originalReturn: 93.947,
  oneLegSteps: 789,
  zeroLegSteps: 211,
  twoLegSteps: 0,
  lowMotionOneLegSteps: 749,
  finalState: "Truncated at the 1,000-step time limit; not terminated.",
  interpretation: "The episode exhibited a prolonged low-motion, one-leg-contact state. This is evidence of incomplete landing behavior in that episode, not proof of sustained airborne hovering or widespread reward hacking."
};

/**
 * Prolonged one-leg-contact episodes (>= 50% of episode duration) across all 100 evaluation seeds.
 */
export const oneLegThreshold = [
  { policyId: "baseline", label: "Baseline", episodes: 1, color: "#94a3b8" },
  { policyId: "c1", label: "C1", episodes: 0, color: "#38bdf8" },
  { policyId: "d1", label: "D1", episodes: 1, color: "#fb923c" },
  { policyId: "d2", label: "D2", episodes: 2, color: "#a78bfa" }
];

/**
 * Key research findings extracted from the recorded evaluation dataset.
 */
export const researchFindings = [
  {
    number: "01",
    tag: "Strongest Observed Performance",
    title: "C1 achieved the strongest observed evaluation performance",
    text: "C1 recorded a mean return of 234.99 and median of 252.72, with 91% of episodes reaching or exceeding 200 return under deterministic evaluation.",
    badge: "Highest Return"
  },
  {
    number: "02",
    tag: "Reward Flaw Diagnostics",
    title: "D1 underperformed the baseline on paired returns",
    text: "The unconstrained hovering incentive degraded landing outcomes: D1 scored a mean difference of −20.87 relative to baseline and lost on 81% of paired evaluation seeds.",
    badge: "Degraded Outcome"
  },
  {
    number: "03",
    tag: "Corrected Reward Shaping",
    title: "D2 outperformed baseline on paired returns but remained below C1",
    text: "Restricting the hover bonus to nonterminal/nontruncated steps improved performance over baseline (+38.79 paired mean difference, 79% wins), yet did not match C1 (234.99 vs 198.79).",
    badge: "Intermediate Gain"
  }
];

/**
 * Official audit reproducibility boundaries & limitations.
 */
export const limitations = [
  "Historical C1 configuration JSON was not found at the expected path during the audit.",
  "Historical C1 wrapper source was not recovered from the searched project files.",
  "The inspected in-memory D2 wrapper does not independently prove the exact implementation used during its original training.",
  "Each policy was trained using one recorded training seed (42).",
  "Some trajectory metrics rely on approximate contact-state heuristics.",
  "Terminal reward thresholds classify landing candidates rather than independently verifying every landing."
];

/**
 * Recommended future research and engineering work.
 */
export const futureWork = [
  "Recovering and archiving exact training code and experiment manifests in version control.",
  "Running multiple independent training seeds (e.g. 5–10 random seeds) to quantify policy variance.",
  "Improving physical landing outcome validation with rigorous kinematic landing detectors.",
  "Recording reward components and dense trajectories continuously during training runs.",
  "Re-running full statistical analysis from raw per-step episode records."
];

/**
 * Helper to get a policy object by its ID.
 * @param {string} id
 * @returns {PolicySummary|undefined}
 */
export function getPolicy(id) {
  return policies.find((p) => p.id === id);
}

/**
 * Formats numbers for clean scientific presentation.
 * @param {number} value
 * @param {number} [digits=2]
 * @returns {string}
 */
export function formatNum(value, digits = 2) {
  if (value === null || value === undefined || isNaN(value)) return "—";
  return Number(value).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}

/**
 * Data validation function ensuring canonical dataset integrity.
 * @returns {boolean}
 * @throws {Error} if validation fails
 */
export function validateDataset() {
  const requiredIds = ["baseline", "c1", "d1", "d2"];
  const ids = new Set(policies.map((p) => p.id));
  
  if (policies.length !== 4 || !requiredIds.every((id) => ids.has(id))) {
    throw new Error("Dataset validation failed: Expected exactly 4 policies: baseline, c1, d1, d2.");
  }

  const numericFields = ["mean", "median", "std", "above200", "trainSeed", "timesteps", "evalEpisodes"];
  for (const policy of policies) {
    for (const field of numericFields) {
      if (typeof policy[field] !== "number" || !Number.isFinite(policy[field])) {
        throw new Error(`Dataset validation failed: Policy ${policy.id} has invalid field '${field}'.`);
      }
    }
  }

  if (
    experimentMeta.evaluationSeeds.count !== 100 ||
    experimentMeta.evaluationSeeds.start !== 10000 ||
    experimentMeta.evaluationSeeds.end !== 10099
  ) {
    throw new Error("Dataset validation failed: Evaluation seed range must be 10000–10099 (100 episodes).");
  }

  if (!Array.isArray(pairedResults) || pairedResults.length !== 3) {
    throw new Error("Dataset validation failed: Paired results must contain 3 comparative records.");
  }

  for (const pair of pairedResults) {
    if (!Number.isFinite(pair.mean) || !Number.isFinite(pair.median) || !Array.isArray(pair.ci) || pair.ci.length !== 2) {
      throw new Error(`Dataset validation failed: Paired result ${pair.id} has malformed metrics.`);
    }
  }

  if (!Array.isArray(trajectoryMetrics) || trajectoryMetrics.length !== 6) {
    throw new Error("Dataset validation failed: Expected exactly 6 trajectory metrics.");
  }

  if (caseStudy.episodeLength !== 1000 || caseStudy.oneLegSteps !== 789 || caseStudy.lowMotionOneLegSteps !== 749) {
    throw new Error("Dataset validation failed: D2 seed 10000 case study figures do not match verified audit values.");
  }

  if (!Array.isArray(limitations) || limitations.length < 6) {
    throw new Error("Dataset validation failed: Missing required limitation entries.");
  }

  return true;
}

// Self-validate upon module loading
validateDataset();
