// Stops the composer from paying for the same failing action over and over.
// It never loosens the quality gate: an action that keeps failing is only
// skipped for a while, then evaluated again.
export const COOLDOWN_FAILURE_THRESHOLD = 3;
export const COOLDOWN_WINDOW_HOURS = 24;

// rows: [{action_id, passed, evaluated_at}] from powerhouse_message_quality_v1.
export function selectCooledDownActionIds(rows, nowMs, {
  threshold = COOLDOWN_FAILURE_THRESHOLD,
  hours = COOLDOWN_WINDOW_HOURS,
} = {}) {
  const since = nowMs - hours * 3600 * 1000;
  const failures = new Map();
  const passedRecently = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const id = String(row?.action_id ?? '').trim();
    const at = Date.parse(String(row?.evaluated_at ?? ''));
    if (!id || !Number.isFinite(at) || at < since || at > nowMs) continue;
    if (row.passed === true) { passedRecently.add(id); continue; }
    failures.set(id, (failures.get(id) || 0) + 1);
  }
  return new Set(
    [...failures].filter(([id, n]) => n >= threshold && !passedRecently.has(id)).map(([id]) => id),
  );
}
