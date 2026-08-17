/**
 * Calculates the area of a polygon on a sphere (Earth) using the spherical shoelace formula.
 * @param coordinates Array of {lat, lng} points. Must be at least 3 points.
 * @returns Area in hectares (ha)
 */
export function calculatePolygonArea(coordinates: { lat: number; lng: number }[]): number {
  if (!coordinates || coordinates.length < 3) return 0;

  const R = 6378137; // Earth's radius in meters
  let area = 0;

  for (let i = 0; i < coordinates.length; i++) {
    const p1 = coordinates[i];
    const p2 = coordinates[(i + 1) % coordinates.length]; // Wrap around to the first point

    const lat1 = (p1.lat * Math.PI) / 180;
    const lng1 = (p1.lng * Math.PI) / 180;
    const lat2 = (p2.lat * Math.PI) / 180;
    const lng2 = (p2.lng * Math.PI) / 180;

    area += (lng2 - lng1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  area = Math.abs((area * R * R) / 2.0);

  // Convert square meters to hectares (1 ha = 10,000 sqm)
  const hectares = area / 10000;
  
  return Number(hectares.toFixed(2));
}

/**
 * Great-circle distance between two points, in metres (haversine). Used for the live readout of how
 * far the surveyor has walked from the last corner they pinned — at plot scale the difference from a
 * flat-earth approximation is nil, but haversine costs the same and does not fall apart on a long
 * boundary or near the poles.
 */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6378137; // metres, matching calculatePolygonArea
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * A plot is only mapped when there is a pin on every corner. Three pins close a triangle, but a
 * surveyed field is recorded corner-to-corner, so four is the floor — more is fine for an
 * irregular plot.
 */
export const MIN_PLOT_CORNERS = 4;

/**
 * True when the pins describe a real plot: at least MIN_PLOT_CORNERS of them, enclosing ground.
 * The area check is what catches pins dropped on top of each other or in a straight line — a count
 * alone accepts four pins that enclose nothing.
 */
export function isPlotMapped(coordinates: { lat: number; lng: number }[]): boolean {
  return (
    Array.isArray(coordinates) &&
    coordinates.length >= MIN_PLOT_CORNERS &&
    calculatePolygonArea(coordinates) > 0
  );
}

/**
 * Validates if a point is inside a polygon using ray casting.
 */
export function isPointInPolygon(point: { lat: number; lng: number }, polygon: { lat: number; lng: number }[]): boolean {
  if (!polygon || polygon.length < 3) return false;
  
  const x = point.lng, y = point.lat;
  let inside = false;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng, yi = polygon[i].lat;
    const xj = polygon[j].lng, yj = polygon[j].lat;
    
    const intersect = ((yi > y) != (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  
  return inside;
}
