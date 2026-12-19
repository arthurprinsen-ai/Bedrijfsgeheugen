// Behavioural scanner signal for bg-interactie. No user agent or other personal data is used or stored.
// A link scanner opens a page and clicks many different elements within about a second; a person does not.
// Rage clicks on one element are excluded by requiring several distinct elements.
export const BURST_WINDOW_MS = 1500;
export const BURST_MIN_CLICKS = 4;
export const BURST_MIN_DISTINCT_ELEMENTS = 3;

export function isScannerClickBurst(events) {
  const clicks = (Array.isArray(events) ? events : [])
    .filter((e) => e && e.gebeurtenis === 'klik' && typeof e.gebeurd_op === 'string')
    .map((e) => ({ t: Date.parse(e.gebeurd_op), key: `${e.element_soort || ''}|${e.element_tekst || ''}|${e.element_doel || ''}` }))
    .filter((e) => Number.isFinite(e.t))
    .sort((a, b) => a.t - b.t);
  for (let i = 0; i + BURST_MIN_CLICKS <= clicks.length; i += 1) {
    let j = i;
    const keys = new Set();
    while (j < clicks.length && clicks[j].t - clicks[i].t <= BURST_WINDOW_MS) {
      keys.add(clicks[j].key);
      j += 1;
    }
    if (j - i >= BURST_MIN_CLICKS && keys.size >= BURST_MIN_DISTINCT_ELEMENTS) return true;
  }
  return false;
}
