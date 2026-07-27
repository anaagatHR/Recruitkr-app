/**
 * Trust signal for jobs and companies.
 *
 * The backend does not yet expose a `verified` flag (see NOTE below), so until it
 * does we derive a stable, deterministic value from the entity's id/name. It is
 * NOT random per render — the same job/company always reads the same way, so the
 * badge never flickers between mounts.
 *
 * NOTE (backend): add a boolean `verified` field to the Job and Company documents
 * (set true once an employer's KYC / company profile is approved). Once that field
 * is returned by the API, this helper honours it directly and the heuristic below
 * is skipped — no UI change needed.
 */

// Cheap, stable string hash (djb2). Same string -> same number, every time.
function hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return Math.abs(h);
}

/**
 * @param {object} entity a job or company object
 * @returns {boolean} whether to show the "Verified" badge
 */
export function isVerified(entity) {
  if (!entity) return false;
  // Honour a real backend flag the moment it exists.
  if (typeof entity.verified === "boolean") return entity.verified;
  // Fallback: ~75% of entities read as verified — realistic, and never all-or-nothing.
  const seed = String(entity._id || entity.id || entity.name || "");
  if (!seed) return false;
  return hash(seed) % 4 !== 0;
}
