import { api } from '../connected/api';
import { validPoint } from './mapRouting.mjs';
export const getTrips = () => api('/trips');
export async function getTripMap(trip) {
  const [destination, activities] = await Promise.all([
    trip.destinationId ? api(`/destinations/${trip.destinationId}`) : Promise.resolve(trip.globalJourney?.stops?.[0]?.city||null),
    api(`/trips/${trip.id}/activities`),
  ]);
  // Support the agreed client data names and the existing PostgreSQL API names.
  return { destination, activities: activities.map(a => {
    const position = [a.latitude ?? a.lat, a.longitude ?? a.lng];
    return { id: String(a.id), name: a.title ?? a.name, place: a.location ?? a.place ?? '',
      description: a.description || '', image: a.imageUrl || a.image || null,
      date: a.localDate || (a.startTime?.length > 10 ? a.startTime.slice(0,10) : null),
      day: a.day, timezone: a.localStart ? a.zone : 'UTC', time: a.localStart || (a.startTime?.length > 10 ? a.startTime.slice(11,16) : a.startTime),
      position: validPoint(position) ? position : null, indoor: a.indoor };
  }) };
}
export function requestRoute(points, signal, mode='driving') {
  return api('/global/route','POST',{points,mode}, {signal});
}
