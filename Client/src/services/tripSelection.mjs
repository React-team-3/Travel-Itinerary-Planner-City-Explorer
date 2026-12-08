export function chooseTrip(rows,explicit,remembered){return rows.find(t=>t.id===explicit)||rows.find(t=>t.id===remembered)||rows.find(t=>t.status==='Ongoing')||rows.filter(t=>t.status==='Upcoming').sort((a,b)=>a.startDate.localeCompare(b.startDate))[0]||rows[0]||null;}
export const tripSections=new Set(['/workspace','/itinerary','/map','/weather','/budget','/expenses','/intelligence']);
export function tripLink(path,id){return id&&tripSections.has(path)?`${path}?tripId=${encodeURIComponent(id)}`:path;}
