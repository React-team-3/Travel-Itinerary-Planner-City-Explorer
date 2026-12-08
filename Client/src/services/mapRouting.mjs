// Coordinates are always [latitude, longitude] inside TripCraft.
export function validPoint(p) {
  return Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
    && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
}
export function routePoints({ mode, origin, destination, places, target }) {
  const stops = places.filter(p => validPoint(p.position));
  const end = target === 'destination' ? destination : stops.find(p => p.id === target)?.position;
  let points;
  if (mode === 'itinerary') points = stops.map(p => p.position);
  else if (target === 'day') points = [origin, ...stops.map(p => p.position)];
  else points = [origin, end];
  if (points.some(p => !validPoint(p))) return [];
  return points.filter((p, i) => i === 0 || p[0] !== points[i-1][0] || p[1] !== points[i-1][1]);
}
export async function getDrivingRoute(points, { fetcher = globalThis.fetch, signal, base = 'https://router.project-osrm.org' } = {}) {
  if (!Array.isArray(points) || points.length < 2 || points.length > 25 || points.some(p => !validPoint(p))) {
    throw new Error('Choose between 2 and 25 different valid route points.');
  }
  const path = points.map(([lat, lng]) => `${lng.toFixed(6)},${lat.toFixed(6)}`).join(';');
  const url = `${base.replace(/\/$/, '')}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true&generate_hints=false`;
  const deadline = AbortSignal.timeout(20000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const res = await fetcher(url, { signal: combined, credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('Routing service unavailable. Please retry.');
  const data = await res.json();
  if (data.code === 'NoRoute' || data.code === 'NoSegment') throw new Error('No drivable route found. Try a nearer starting point or city preview.');
  const r = data.routes?.[0];
  const coords = r?.geometry?.coordinates;
  if (data.code !== 'Ok' || !Number.isFinite(r?.distance) || r.distance < 0 || !Number.isFinite(r?.duration) || r.duration < 0 || r.geometry?.type !== 'LineString' || !Array.isArray(coords) || coords.length < 2 || !coords.every(p => Array.isArray(p) && validPoint([p[1],p[0]]))) {
    throw new Error('No verified road geometry returned. No route has been drawn.');
  }
  const legs = Array.isArray(r.legs) ? r.legs.map(l => ({
    distance: l.distance, duration: l.duration,
    steps: (Array.isArray(l.steps) ? l.steps : []).filter(s => Number.isFinite(s.distance)).map(s => ({
      type: s.maneuver?.type || '', modifier: s.maneuver?.modifier || '', name: s.name || '', distance: s.distance,
    })),
  })) : [];
  return { distance: r.distance, duration: r.duration, coordinates: coords.map(([lng,lat]) => [lat,lng]), legs, source: 'OSRM / OpenStreetMap' };
}
