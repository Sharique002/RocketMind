/**
 * @file RocketMind Flight History & Trajectory Data Manager
 * Manages fetching, caching, filtering, and validating recorded PPO trajectories.
 * Ensures data-driven simulation without fabricating unrecorded simulation steps.
 */

// In-memory cache of loaded trajectory records
const trajectoryCache = new Map();

// Cached manifest data
let manifestCache = null;

/**
 * Fetches the global flight history manifest.
 * @returns {Promise<Object>}
 */
export async function loadManifest() {
  if (manifestCache) return manifestCache;
  try {
    const res = await fetch("metrics/flight_history/manifest.json");
    if (!res.ok) throw new Error(`HTTP ${res.status} loading manifest`);
    manifestCache = await res.json();
    return manifestCache;
  } catch (err) {
    console.error("Failed to load flight history manifest:", err);
    return {
      environment: "Gymnasium LunarLander-v3",
      episodes: [],
      replay_seeds: [10000, 10001, 10002, 10005, 10010, 10020, 10042, 10099],
      policies: ["baseline", "c1", "d1", "d2"]
    };
  }
}

/**
 * Fetches the trajectory for a specific policy and seed.
 * @param {string} policy
 * @param {number|string} seed
 * @returns {Promise<Object|null>}
 */
export async function loadTrajectory(policy, seed) {
  const cacheKey = `${policy}_${seed}`;
  if (trajectoryCache.has(cacheKey)) {
    return trajectoryCache.get(cacheKey);
  }

  const url = `metrics/flight_history/${policy}/${seed}.json`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 404) return null; // Expected when seed has no replay
      throw new Error(`HTTP ${res.status} loading trajectory`);
    }
    const data = await res.json();
    validateTrajectory(data);
    trajectoryCache.set(cacheKey, data);
    return data;
  } catch (err) {
    console.warn(`Trajectory not found or invalid at ${url}:`, err.message);
    return null;
  }
}

/**
 * Validates trajectory data schema.
 * @param {Object} data
 */
export function validateTrajectory(data) {
  if (!data || !data.metadata || !Array.isArray(data.steps)) {
    throw new Error("Invalid trajectory schema: missing metadata or steps array.");
  }
  if (data.steps.length === 0) {
    throw new Error("Empty trajectory: steps array has 0 entries.");
  }
  const first = data.steps[0];
  const requiredFields = ["step", "x", "y", "vx", "vy", "angle", "angular_velocity", "action", "reward"];
  for (const field of requiredFields) {
    if (typeof first[field] !== "number") {
      throw new Error(`Invalid trajectory step: field '${field}' is not a number.`);
    }
  }
  return true;
}

/**
 * Filters the manifest episodes based on user criteria.
 * @param {Array<Object>} episodes
 * @param {Object} filters
 * @returns {Array<Object>}
 */
export function filterEpisodes(episodes, { policy = "all", outcome = "all", hasReplayOnly = false, searchQuery = "" } = {}) {
  if (!Array.isArray(episodes)) return [];

  return episodes.filter((ep) => {
    if (policy !== "all" && ep.policy !== policy) return false;
    if (outcome !== "all" && ep.outcome !== outcome) return false;
    if (hasReplayOnly && !ep.has_replay) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      const matchSeed = String(ep.seed).includes(q);
      const matchPolicy = ep.policy.toLowerCase().includes(q);
      const matchOutcome = ep.outcome.toLowerCase().includes(q);
      if (!matchSeed && !matchPolicy && !matchOutcome) return false;
    }
    return true;
  });
}
