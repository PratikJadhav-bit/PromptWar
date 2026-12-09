/** Key-free Google Maps deep links (no secrets, no network calls). */

const inRange = (n: number, min: number, max: number): boolean =>
  Number.isFinite(n) && n >= min && n <= max;

/** Google Maps link for a (publicly bucketed) coordinate pair, or null if invalid. */
export function mapsLink(lat?: number, lng?: number): string | null {
  if (lat === undefined || lng === undefined) return null;
  if (!inRange(lat, -90, 90) || !inRange(lng, -180, 180)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(4)},${lng.toFixed(4)}`;
}
