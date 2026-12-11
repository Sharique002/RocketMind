/**
 * @file RocketMind Automated Research Data & Visualization Test Suite
 * Validates canonical precision numbers, statistical intervals,
 * trajectory metrics, limitation boundaries, and SVG chart generation.
 */

import assert from "node:assert/strict";
import {
  caseStudy,
  experimentMeta,
  formatNum,
  getPolicy,
  limitations,
  oneLegThreshold,
  pairedResults,
  policies,
  trajectoryMetrics,
  validateDataset
} from "../src/data.js";

import {
  createForestPlot,
  createPolicyBarChart,
  createTrajectoryComparisonChart
} from "../src/charts.js";

console.log("🧪 Starting RocketMind Verification Suite...\n");

let passedTests = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// 1. Data Integrity & Validation Routine
test("validateDataset() executes successfully and returns true", () => {
  assert.equal(validateDataset(), true);
});

// 2. Evaluation Metadata
test("experimentMeta contains verified benchmark parameters", () => {
  assert.equal(experimentMeta.environment, "Gymnasium LunarLander-v3");
  assert.equal(experimentMeta.algorithm, "PPO (Proximal Policy Optimization)");
  assert.equal(experimentMeta.timesteps, 1000000);
  assert.equal(experimentMeta.trainingSeed, 42);
  assert.equal(experimentMeta.evaluationSeeds.count, 100);
  assert.equal(experimentMeta.evaluationSeeds.start, 10000);
  assert.equal(experimentMeta.evaluationSeeds.end, 10099);
});

// 3. Four Canonical Policies
test("All four canonical policies exist with exact verified precision metrics", () => {
  assert.equal(policies.length, 4);

  const baseline = getPolicy("baseline");
  assert.ok(baseline);
  assert.equal(baseline.mean, 160.0032);
  assert.equal(baseline.median, 202.009);
  assert.equal(baseline.std, 98.5732);
  assert.equal(baseline.above200, 54);
  assert.equal(baseline.trainSeed, 42);

  const c1 = getPolicy("c1");
  assert.ok(c1);
  assert.equal(c1.mean, 234.9947);
  assert.equal(c1.median, 252.7178);
  assert.equal(c1.std, 67.8932);
  assert.equal(c1.above200, 91);
  assert.equal(c1.trainSeed, 42);

  const d1 = getPolicy("d1");
  assert.ok(d1);
  assert.equal(d1.mean, 139.1312);
  assert.equal(d1.median, 170.4538);
  assert.equal(d1.std, 84.5002);
  assert.equal(d1.above200, 13);
  assert.equal(d1.trainSeed, 42);

  const d2 = getPolicy("d2");
  assert.ok(d2);
  assert.equal(d2.mean, 198.7887);
  assert.equal(d2.median, 225.6938);
  assert.equal(d2.std, 74.6105);
  assert.equal(d2.above200, 74);
  assert.equal(d2.trainSeed, 42);
});

// 4. Paired Seed Statistical Comparisons
test("Paired evaluation results contain exact bootstrap 95% CIs and win counts", () => {
  assert.equal(pairedResults.length, 3);

  const c1Pair = pairedResults.find((p) => p.id === "c1");
  assert.ok(c1Pair);
  assert.equal(c1Pair.mean, 74.99);
  assert.equal(c1Pair.median, 52.45);
  assert.equal(c1Pair.modelWins, 94);
  assert.equal(c1Pair.baselineWins, 6);
  assert.deepEqual(c1Pair.ci, [55.26, 95.62]);

  const d1Pair = pairedResults.find((p) => p.id === "d1");
  assert.ok(d1Pair);
  assert.equal(d1Pair.mean, -20.87);
  assert.equal(d1Pair.median, -32.78);
  assert.equal(d1Pair.modelWins, 19);
  assert.equal(d1Pair.baselineWins, 81);
  assert.deepEqual(d1Pair.ci, [-38.76, -2.65]);

  const d2Pair = pairedResults.find((p) => p.id === "d2");
  assert.ok(d2Pair);
  assert.equal(d2Pair.mean, 38.79);
  assert.equal(d2Pair.median, 22.31);
  assert.equal(d2Pair.modelWins, 79);
  assert.equal(d2Pair.baselineWins, 21);
  assert.deepEqual(d2Pair.ci, [18.67, 59.47]);
});

// 5. Trajectory Diagnostics
test("Trajectory diagnostic metrics match verified canonical values", () => {
  assert.equal(trajectoryMetrics.length, 6);

  const epLen = trajectoryMetrics.find((m) => m.id === "episodeLength");
  assert.deepEqual(epLen.values, { baseline: 428.4, c1: 324.4, d1: 664.7, d2: 412.9 });

  const hover = trajectoryMetrics.find((m) => m.id === "hoverConditions");
  assert.deepEqual(hover.values, { baseline: 18.06, c1: 14.0, d1: 25.16, d2: 18.51 });

  const proxy = trajectoryMetrics.find((m) => m.id === "airborneProxy");
  assert.ok(proxy.isDiagnosticProxy);
  assert.deepEqual(proxy.values, { baseline: 10.05, c1: 2.54, d1: 18.96, d2: 8.6 });

  const longest = trajectoryMetrics.find((m) => m.id === "longestRun");
  assert.deepEqual(longest.values, { baseline: 14.4, c1: 6.6, d1: 32.6, d2: 21.8 });

  const maxRun = trajectoryMetrics.find((m) => m.id === "maximumRun");
  assert.deepEqual(maxRun.values, { baseline: 88, c1: 78, d1: 317, d2: 732 });

  const timeLimit = trajectoryMetrics.find((m) => m.id === "timeLimit");
  assert.deepEqual(timeLimit.values, { baseline: 4, c1: 1, d1: 7, d2: 6 });
});

// 6. Case Study & One-Leg Thresholds
test("D2 Seed-10000 case study and prolonged contact counts match audit report", () => {
  assert.equal(caseStudy.episodeLength, 1000);
  assert.equal(caseStudy.originalReturn, 93.947);
  assert.equal(caseStudy.oneLegSteps, 789);
  assert.equal(caseStudy.zeroLegSteps, 211);
  assert.equal(caseStudy.twoLegSteps, 0);
  assert.equal(caseStudy.lowMotionOneLegSteps, 749);

  assert.deepEqual(
    oneLegThreshold.map((i) => ({ label: i.label, episodes: i.episodes })),
    [
      { label: "Baseline", episodes: 1 },
      { label: "C1", episodes: 0 },
      { label: "D1", episodes: 1 },
      { label: "D2", episodes: 2 }
    ]
  );
});

// 7. Limitations & Epistemic Boundaries
test("All required reproducibility limitations are recorded", () => {
  assert.equal(limitations.length, 6);
  assert.ok(limitations.some((l) => l.includes("Historical C1 configuration JSON")));
  assert.ok(limitations.some((l) => l.includes("Historical C1 wrapper source")));
  assert.ok(limitations.some((l) => l.includes("in-memory D2 wrapper")));
  assert.ok(limitations.some((l) => l.includes("one recorded training seed (42)")));
  assert.ok(limitations.some((l) => l.includes("approximate contact-state heuristics")));
  assert.ok(limitations.some((l) => l.includes("classify landing candidates")));
});

// 8. Number Formatting Utility
test("formatNum produces clean strings without precision loss", () => {
  assert.equal(formatNum(160.0032, 2), "160.00");
  assert.equal(formatNum(234.9947, 4), "234.9947");
  assert.equal(formatNum(null), "—");
});

// 9. SVG Chart Generation
test("createPolicyBarChart outputs valid SVG with axes and bars", () => {
  const chartSvg = createPolicyBarChart([
    { id: "c1", label: "C1", value: 234.99, color: "#38bdf8", std: 67.89 }
  ], { showStd: true });

  assert.ok(chartSvg.includes("<svg"));
  assert.ok(chartSvg.includes("</svg>"));
  assert.ok(chartSvg.includes("234.99"));
  assert.ok(chartSvg.includes("chart-wrapper"));
});

test("createForestPlot outputs valid SVG with zero-reference line", () => {
  const forestSvg = createForestPlot(pairedResults);
  assert.ok(forestSvg.includes("<svg"));
  assert.ok(forestSvg.includes("</svg>"));
  assert.ok(forestSvg.includes("C1 − Baseline"));
  assert.ok(forestSvg.includes("+74.99"));
  assert.ok(forestSvg.includes("Zero Reference (No Difference)"));
});

test("createTrajectoryComparisonChart outputs valid grouped SVG", () => {
  const trajSvg = createTrajectoryComparisonChart(
    policies.map((p) => ({ id: p.id, short: p.short, color: p.color })),
    [trajectoryMetrics[0]]
  );
  assert.ok(trajSvg.includes("<svg"));
  assert.ok(trajSvg.includes("Mean episode length"));
  assert.ok(trajSvg.includes("428.4"));
});

// 12. Flight History & Manifest Validation
import fs from "node:fs";
import { validateTrajectory, filterEpisodes } from "../src/flightHistory.js";

test("Flight history manifest contains 400 episodes across all 4 policies", () => {
  const manifestData = JSON.parse(fs.readFileSync("metrics/flight_history/manifest.json", "utf-8"));
  assert.equal(manifestData.environment, "Gymnasium LunarLander-v3");
  assert.equal(manifestData.episodes.length, 400);
  assert.deepEqual(manifestData.policies, ["baseline", "c1", "d1", "d2"]);

  // 100 episodes per policy
  for (const pol of ["baseline", "c1", "d1", "d2"]) {
    const polEps = manifestData.episodes.filter((e) => e.policy === pol);
    assert.equal(polEps.length, 100);
  }

  // Seeds 10000 to 10099
  const seeds = new Set(manifestData.episodes.map((e) => e.seed));
  assert.equal(seeds.size, 100);
  assert.ok(seeds.has(10000));
  assert.ok(seeds.has(10099));
});

test("D2 Seed 10000 flight trajectory exists and matches verified audit values", () => {
  const d2Path = "metrics/flight_history/d2/10000.json";
  assert.ok(fs.existsSync(d2Path), "D2 seed 10000 trajectory file must exist");
  const d2Data = JSON.parse(fs.readFileSync(d2Path, "utf-8"));

  assert.equal(validateTrajectory(d2Data), true);
  assert.equal(d2Data.metadata.policy, "d2");
  assert.equal(d2Data.metadata.seed, 10000);
  assert.equal(d2Data.metadata.episode_length, 1000);
  assert.equal(d2Data.steps.length, 1000);
  assert.equal(d2Data.metadata.total_reward, 93.947);
  assert.equal(d2Data.metadata.outcome, "TIME LIMIT");
  assert.equal(d2Data.metadata.contact_summary.one_leg_contact_steps, 789);
  assert.equal(d2Data.metadata.contact_summary.zero_leg_contact_steps, 211);
  assert.equal(d2Data.metadata.contact_summary.two_leg_contact_steps, 0);
  assert.equal(d2Data.metadata.contact_summary.hover_condition_steps, 749);
});

test("filterEpisodes correctly filters episodes by policy, outcome, and search query", () => {
  const sample = [
    { policy: "baseline", seed: 10000, outcome: "landing_candidate", return: 245.2, has_replay: true },
    { policy: "d2", seed: 10000, outcome: "time_limit_truncated", return: 93.9, has_replay: true },
    { policy: "d1", seed: 10050, outcome: "crash_or_out_of_bounds", return: -120.4, has_replay: false }
  ];

  const onlyD2 = filterEpisodes(sample, { policy: "d2" });
  assert.equal(onlyD2.length, 1);
  assert.equal(onlyD2[0].policy, "d2");

  const onlyCandidates = filterEpisodes(sample, { outcome: "landing_candidate" });
  assert.equal(onlyCandidates.length, 1);
  assert.equal(onlyCandidates[0].seed, 10000);

  const onlyReplay = filterEpisodes(sample, { hasReplayOnly: true });
  assert.equal(onlyReplay.length, 2);

  const searchSeed = filterEpisodes(sample, { searchQuery: "10050" });
  assert.equal(searchSeed.length, 1);
  assert.equal(searchSeed[0].policy, "d1");
});

console.log(`\n🎉 All ${passedTests} tests passed successfully!`);
