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
